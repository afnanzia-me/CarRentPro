import { NextResponse, type NextRequest } from 'next/server'
import { getToken } from 'next-auth/jwt'

export default async function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname
  // `/vehicles` is also the fleet page; allow only its local static image files
  // through before authentication so browser image requests are never redirected.
  if (path.startsWith('/vehicles/') && /\.(?:webp|svg)$/i.test(path)) return NextResponse.next()
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET })
  if (!token) {
    if (path.startsWith('/api/')) return NextResponse.json({ error: 'Authentication required', code: 'UNAUTHENTICATED' }, { status: 401 })
    const login = new URL('/login', req.url)
    login.searchParams.set('callbackUrl', path)
    return NextResponse.redirect(login)
  }
  const role = String(token.role || '')
  const permissions = new Set(Array.isArray(token.permissions) ? token.permissions.map(String) : [])
  const method = req.method
  const restricted: Record<string, (p: string, m: string) => boolean> = {
    Customer: (p, m) => p.startsWith('/api/customer') || p.startsWith('/api/receipts/') || p.startsWith('/api/notifications') || (p === '/api/bookings/availability' && m === 'GET'),
    Driver: (p, m) => p.startsWith('/api/driver') || p.startsWith('/api/notifications') || (p === '/api/bookings/availability' && m === 'GET'),
    Maintenance: (p, m) => p.startsWith('/api/maintenance') || (p.startsWith('/api/vehicles') && m === 'GET') || p.startsWith('/api/notifications'),
  }
  if (path.startsWith('/api/') && restricted[role] && !restricted[role](path, method)) {
    return NextResponse.json({ error: 'Permission denied', code: 'FORBIDDEN' }, { status: 403 })
  }
  const required = path.startsWith('/api/admin') ? 'admin_manage'
    : path.startsWith('/api/roles') || path === '/api/permissions' ? 'manage_roles'
    : path.startsWith('/api/employees') ? 'manage_employees'
    : path.startsWith('/api/vehicles') ? (method === 'GET' ? 'view_vehicles' : 'manage_vehicles')
    : path.startsWith('/api/customers') ? (method === 'GET' ? 'view_customers' : 'add_customer')
    : path.startsWith('/api/payments') ? (method === 'GET' ? 'view_payments' : 'record_payment')
    : path.startsWith('/api/returns') ? 'process_return'
    : path.startsWith('/api/reports') ? 'view_reports'
    : path === '/api/dashboard' ? 'view_dashboard'
    : path === '/api/bookings/availability' ? 'view_vehicles'
    : path.startsWith('/api/bookings') ? (method === 'GET' ? 'view_bookings' : 'create_booking')
    : null
  if (required && !permissions.has(required) && !permissions.has('admin_manage')) {
    return NextResponse.json({ error: 'Permission denied', code: 'FORBIDDEN' }, { status: 403 })
  }
  if ((path==='/customer'||path.startsWith('/customer/')) && role !== 'Customer') return NextResponse.redirect(new URL('/dashboard', req.url))
  if ((path==='/driver'||path.startsWith('/driver/')) && role !== 'Driver') return NextResponse.redirect(new URL('/dashboard', req.url))
  if (path.startsWith('/maintenance') && role !== 'Maintenance' && !permissions.has('admin_manage')) return NextResponse.redirect(new URL('/dashboard', req.url))
  if (path === '/dashboard' && role === 'Customer') return NextResponse.redirect(new URL('/customer', req.url))
  if (path === '/dashboard' && role === 'Driver') return NextResponse.redirect(new URL('/driver', req.url))
  if (path === '/dashboard' && role === 'Maintenance') return NextResponse.redirect(new URL('/maintenance/dashboard', req.url))
  const adminPages = ['/vehicles','/bookings','/returns','/payments','/payment-evidence','/expenses','/customers','/employees','/roles','/branches','/reports','/settings','/drivers','/refunds','/policies','/audit','/checkouts','/cancellations']
  if (!path.startsWith('/api/') && adminPages.some(p => path === p || path.startsWith(`${p}/`)) && !permissions.has('admin_manage')) {
    const home = role==='Customer'?'/customer':role==='Driver'?'/driver':role==='Maintenance'?'/maintenance/dashboard':'/dashboard'
    return NextResponse.redirect(new URL(home, req.url))
  }
  return NextResponse.next()
}

export const config = {
  matcher: ['/dashboard/:path*','/customer/:path*','/driver/:path*','/vehicles/:path*','/maintenance/:path*','/bookings/:path*','/returns/:path*','/payments/:path*','/payment-evidence/:path*','/expenses/:path*','/customers/:path*','/employees/:path*','/roles/:path*','/branches/:path*','/reports/:path*','/settings/:path*','/drivers/:path*','/refunds/:path*','/policies/:path*','/audit/:path*','/checkouts/:path*','/cancellations/:path*','/api/((?!auth/|register).*)'],
}
