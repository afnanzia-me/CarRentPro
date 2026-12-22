'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut, useSession } from 'next-auth/react'
import { cn, getInitials } from '@/lib/utils'
import { isActiveNavigation } from '@/lib/navigation'
import {
  LayoutDashboard, Car, Wrench, CalendarCheck, RotateCcw,
  CreditCard, Receipt, Users, UserCog, Shield, FileText,
  BarChart3, Settings, LogOut, Building2, UserCheck, WalletCards, ScrollText, SlidersHorizontal, Bell, UserCircle, History,
} from 'lucide-react'

const navItems = [
  { section: 'MAIN',       items: [{ href: '/dashboard',           label: 'Dashboard',           icon: LayoutDashboard }] },
  { section: 'FLEET',      items: [{ href: '/vehicles',            label: 'Vehicles',             icon: Car             },
                                    { href: '/maintenance',         label: 'Maintenance',          icon: Wrench          }] },
  { section: 'OPERATIONS', items: [{ href: '/bookings',            label: 'Bookings',             icon: CalendarCheck   },
                                    { href: '/cancellations',       label: 'Cancellations',        icon: CalendarCheck   },
                                    { href: '/checkouts',           label: 'Checkout & Returns',   icon: RotateCcw       },
                                    { href: '/returns',             label: 'Returns',              icon: RotateCcw       },
                                    { href: '/drivers',             label: 'Drivers',              icon: UserCheck       }] },
  { section: 'FINANCE',    items: [{ href: '/payments',            label: 'Payments',             icon: CreditCard      },
                                    { href: '/payment-evidence',    label: 'Evidence Review',      icon: Receipt         },
                                    { href: '/refunds',             label: 'Ledger & Refunds',      icon: WalletCards     },
                                    { href: '/expenses',            label: 'Expenses',             icon: Receipt         }] },
  { section: 'PEOPLE',     items: [{ href: '/customers',           label: 'Customers',            icon: Users           },
                                    { href: '/customers/verifications', label: 'Customer Verification', icon: UserCheck     },
                                    { href: '/employees',           label: 'Employees',            icon: UserCog         }] },
  { section: 'ADMIN',      items: [{ href: '/roles',               label: 'Roles & Permissions',  icon: Shield          },
                                    { href: '/branches',            label: 'Branches',             icon: Building2       }] },
  { section: 'REPORTS',    items: [{ href: '/reports/monthly',     label: 'Monthly Report',       icon: FileText        },
                                    { href: '/reports/analytics',   label: 'Analytics',            icon: BarChart3       },
                                    { href: '/reports/overdue',     label: 'Overdue',              icon: CalendarCheck   }] },
  { section: 'SYSTEM',     items: [{ href: '/settings',            label: 'Settings',             icon: Settings        }] },
  { section: 'CONTROL',    items: [{ href: '/policies',            label: 'Business Policies',    icon: SlidersHorizontal },
                                    { href: '/audit',               label: 'Audit Log',             icon: ScrollText      }] },
]

export function Sidebar() {
  const pathname = usePathname()
  const { data: session } = useSession()
  const role=(session?.user as any)?.role
  const roleItems=role==='Customer'?[{section:'CUSTOMER',items:[{href:'/customer',label:'Dashboard',icon:LayoutDashboard},{href:'/customer/vehicles',label:'Browse Vehicles',icon:Car},{href:'/customer/bookings/new',label:'New Booking',icon:CalendarCheck},{href:'/customer/bookings',label:'My Bookings',icon:History},{href:'/customer/rentals',label:'Rentals',icon:RotateCcw},{href:'/customer/payments',label:'Payments & Receipts',icon:CreditCard},{href:'/customer/feedback',label:'Feedback',icon:FileText},{href:'/customer/profile',label:'Profile',icon:UserCircle},{href:'/customer/notifications',label:'Notifications',icon:Bell}]}]:role==='Driver'?[{section:'DRIVER',items:[{href:'/driver',label:'Dashboard',icon:LayoutDashboard},{href:'/driver/assignments',label:'Assignments',icon:CalendarCheck},{href:'/driver/schedule',label:'Schedule',icon:History},{href:'/driver/history',label:'Trip History',icon:RotateCcw},{href:'/driver/incidents',label:'Incidents & Faults',icon:Wrench},{href:'/driver/profile',label:'Profile & Leave',icon:UserCircle},{href:'/driver/notifications',label:'Notifications',icon:Bell}]}]:role==='Maintenance'?[{section:'MAINTENANCE',items:[{href:'/maintenance/dashboard',label:'Dashboard',icon:LayoutDashboard},{href:'/maintenance/vehicles',label:'Vehicle Condition',icon:Car},{href:'/maintenance/requests',label:'Repair Requests',icon:Wrench},{href:'/maintenance/work-orders',label:'Work Orders',icon:CalendarCheck},{href:'/maintenance/inspections',label:'Inspections',icon:UserCheck},{href:'/maintenance/providers',label:'Service Providers',icon:Building2},{href:'/maintenance/parts',label:'Parts & Usage',icon:Settings},{href:'/maintenance/history',label:'Service History',icon:History},{href:'/maintenance/profile',label:'Profile',icon:UserCircle},{href:'/maintenance/notifications',label:'Notifications',icon:Bell}]}]:navItems

  const hrefs=roleItems.flatMap(group=>group.items.map(item=>item.href))
  return (
    <aside className="fixed top-0 left-0 h-full w-[240px] bg-slate-800 hidden md:flex flex-col z-50 overflow-y-auto">
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-slate-700">
        <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center flex-shrink-0">
          <Car className="w-5 h-5 text-white" />
        </div>
        <div>
          <p className="text-white font-bold text-sm leading-none">CarRent Pro</p>
          <p className="text-slate-400 text-xs mt-0.5">Management System</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-5">
        {roleItems.map(({ section, items }) => (
          <div key={section}>
            <p className="text-slate-500 text-[10px] font-semibold uppercase tracking-widest px-2 mb-1">{section}</p>
            {items.map(({ href, label, icon: Icon }) => {
              const active = isActiveNavigation(pathname, href, hrefs)
              return (
                <Link key={href} href={href}
                  className={cn('flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all mb-0.5',
                    active ? 'bg-blue-600 text-white font-medium' : 'text-slate-400 hover:bg-slate-700 hover:text-white'
                  )}>
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  {label}
                </Link>
              )
            })}
          </div>
        ))}
      </nav>

      {/* User footer */}
      <div className="px-3 py-4 border-t border-slate-700">
        <div className="flex items-center gap-3 px-2 mb-3">
          <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
            {getInitials(session?.user?.name || 'U')}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white text-xs font-medium truncate">{session?.user?.name}</p>
            <p className="text-slate-400 text-[11px] truncate">{(session?.user as any)?.role}</p>
          </div>
        </div>
        <button onClick={() => signOut({ callbackUrl: '/login' })}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-slate-400 hover:bg-red-900/30 hover:text-red-400 text-sm transition-colors">
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </aside>
  )
}
