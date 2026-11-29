import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { jsonSafe } from '@/lib/json-safe'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const search = searchParams.get('search')
  const customers = await prisma.customer.findMany({
    where: search ? {
      OR: [
        { fullName:  { contains: search } },
        { cnic:      { contains: search } },
        { phone:     { contains: search } },
      ]
    } : {},
    include: {
      _count: { select: { bookings: true } },
      bookings: { include: { payment: { select: { amountPaid: true, status: true } } } }
    },
    orderBy: { createdAt: 'desc' }
  })
  const enriched = customers.map(c => ({
    ...c,
    totalSpent: c.bookings.reduce((s,b) => s + Number(b.payment?.amountPaid || 0), 0),
    totalBookings: c._count.bookings
  }))
  return NextResponse.json(jsonSafe(enriched))
}

export async function POST(req: Request) {
  const body = await req.json()
  if (!body.fullName || !body.cnic || !body.phone || !body.licenseNumber || !body.licenseExpiry) return NextResponse.json({ error: 'Required customer fields are missing' }, { status: 400 })
  const customer = await prisma.customer.create({
    data: {
      fullName: body.fullName, cnic: body.cnic, email: body.email || null,
      phone: body.phone, address: body.address || null,
      licenseNumber: body.licenseNumber, licenseExpiry: new Date(body.licenseExpiry),
      notes: body.notes || null
    }
  })
  return NextResponse.json(jsonSafe(customer))
}
