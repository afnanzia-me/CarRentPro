'use client'
import { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import { Car, CalendarCheck, Clock, CheckCircle, TrendingUp, TrendingDown, DollarSign, AlertTriangle, Wrench, Phone } from 'lucide-react'
import { formatPKR, formatDate } from '@/lib/utils'
import Link from 'next/link'

export default function DashboardPage() {
  const [data,    setData]    = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/dashboard').then(r => r.json()).then(d => { setData(d); setLoading(false) })
    const overduePoll = window.setInterval(() => fetch('/api/notifications/overdue', { method: 'POST' }), 5 * 60 * 1000)
    return () => window.clearInterval(overduePoll)
  }, [])

  if (loading) return <DashboardSkeleton/>
  if (!data)   return <div className="text-center py-20 text-gray-400">Failed to load dashboard</div>

  const { kpi, financial, overdueBookings, maintenanceDue, recentBookings, monthlyRevenue } = data

  const revChange = financial.lastMonthRev > 0
    ? Math.round(((financial.thisMonthRev - financial.lastMonthRev) / financial.lastMonthRev) * 100)
    : 0

  const kpiTiles = [
    { label: 'Total Vehicles',      value: kpi.totalVehicles,    icon: Car,          color: 'blue',   href: '/vehicles' },
    { label: 'Available',           value: kpi.availableVehicles,icon: CheckCircle,  color: 'green',  href: '/vehicles?status=Available' },
    { label: 'Rented Out',          value: kpi.rentedVehicles,   icon: TrendingUp,   color: 'indigo', href: '/bookings?status=Confirmed' },
    { label: 'Unconfirmed',         value: kpi.unconfirmedCount, icon: Clock,        color: 'amber',  href: '/bookings?status=Unconfirmed' },
    { label: 'This Month Bookings', value: kpi.thisMonthBookings,icon: CalendarCheck,color: 'purple', href: '/bookings' },
    { label: 'Overdue',             value: kpi.overdueCount,     icon: AlertTriangle,color: 'red',    href: '/reports/overdue' },
  ]

  const colorMap: Record<string, string> = {
    blue:   'bg-blue-50 text-blue-600',
    green:  'bg-green-50 text-green-600',
    indigo: 'bg-indigo-50 text-indigo-600',
    amber:  'bg-amber-50 text-amber-700',
    purple: 'bg-purple-50 text-purple-600',
    red:    'bg-red-50 text-red-600',
  }

  const fleetPieData = [
    { name: 'Available', value: kpi.availableVehicles, color: '#16a34a' },
    { name: 'Rented',    value: kpi.rentedVehicles,    color: '#2563eb' },
    { name: 'Other',     value: kpi.totalVehicles - kpi.availableVehicles - kpi.rentedVehicles, color: '#d97706' },
  ].filter(d => d.value > 0)

  const badgeClass: Record<string, string> = {
    Confirmed: 'bg-green-100 text-green-700', Unconfirmed: 'bg-amber-100 text-amber-700',
    Cancelled: 'bg-red-100 text-red-700',     Completed: 'bg-gray-100 text-gray-600',
    Paid: 'bg-green-100 text-green-700',      Unpaid: 'bg-red-100 text-red-700',
    Partial: 'bg-amber-100 text-amber-700',
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-500 mt-0.5">{new Date().toLocaleDateString('en-PK', { weekday:'long', year:'numeric', month:'long', day:'numeric' })}</p>
        </div>
        <Link href="/bookings/new" className="btn btn-primary flex items-center gap-2">
          + New Booking
        </Link>
      </div>

      {/* Overdue alert */}
      {overdueBookings?.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-600"/>
              <p className="font-semibold text-red-800">{overdueBookings.length} Vehicle{overdueBookings.length > 1 ? 's' : ''} Overdue — Not Yet Returned</p>
            </div>
            <Link href="/reports/overdue" className="text-sm text-red-600 hover:underline font-medium">View Report →</Link>
          </div>
          <div className="space-y-2">
            {overdueBookings.slice(0, 3).map((b: any) => (
              <div key={b.id} className="flex items-center justify-between bg-white rounded-lg px-3 py-2 text-sm border border-red-100">
                <div>
                  <span className="font-mono text-red-700 font-medium text-xs">{b.bookingCode}</span>
                  <span className="mx-2 text-gray-400">·</span>
                  <span className="text-gray-700">{b.customer?.fullName}</span>
                  <span className="mx-2 text-gray-400">·</span>
                  <span className="text-gray-500">{b.vehicle?.make} {b.vehicle?.model}</span>
                  <span className="ml-2 text-red-600 font-medium">Due {formatDate(b.endDate)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <a href={`tel:${b.customer?.phone}`} className="flex items-center gap-1 text-xs text-gray-500 hover:text-blue-600">
                    <Phone className="w-3 h-3"/>{b.customer?.phone}
                  </a>
                  <Link href={`/bookings/${b.id}`} className="text-xs text-white bg-red-600 hover:bg-red-700 px-2 py-1 rounded font-medium">Process Return</Link>
                </div>
              </div>
            ))}
            {overdueBookings.length > 3 && <p className="text-xs text-red-600 text-center">+{overdueBookings.length - 3} more overdue</p>}
          </div>
        </div>
      )}

      {/* Maintenance due alert */}
      {maintenanceDue?.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Wrench className="w-5 h-5 text-amber-600"/>
              <p className="font-semibold text-amber-800">{maintenanceDue.length} Vehicle{maintenanceDue.length > 1 ? 's' : ''} Due for Maintenance This Month</p>
            </div>
            <Link href="/maintenance" className="text-sm text-amber-700 hover:underline font-medium">View →</Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {maintenanceDue.map((m: any) => (
              <span key={m.id} className="text-xs bg-white border border-amber-200 rounded-lg px-2 py-1 text-amber-800">
                {m.vehicle?.make} {m.vehicle?.model} — {m.maintenanceType} ({formatDate(m.scheduledDate)})
              </span>
            ))}
          </div>
        </div>
      )}

      {/* KPI tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpiTiles.map(({ label, value, icon: Icon, color, href }) => (
          <Link key={label} href={href}
            className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 flex flex-col justify-between min-h-[110px] hover:shadow-md hover:border-blue-200 transition group">
            <div className="flex items-start justify-between">
              <p className="text-xs text-gray-500 uppercase tracking-wide font-medium leading-tight">{label}</p>
              <span className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${colorMap[color]} group-hover:scale-110 transition-transform`}>
                <Icon className="w-4 h-4"/>
              </span>
            </div>
            <p className="text-4xl font-bold text-gray-900 mt-2">{value ?? 0}</p>
          </Link>
        ))}
      </div>

      {/* Financial tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 border-l-4 border-l-green-500">
          <div className="flex items-center gap-2 mb-1"><TrendingUp className="w-4 h-4 text-green-600"/><p className="text-xs text-gray-500 uppercase tracking-wide">This Month Revenue</p></div>
          <p className="text-xl font-bold text-gray-900">{formatPKR(financial.thisMonthRev)}</p>
          <p className={`text-xs mt-1 ${revChange >= 0 ? 'text-green-600' : 'text-red-500'}`}>
            {revChange >= 0 ? '↑' : '↓'} {Math.abs(revChange)}% vs last month
          </p>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 border-l-4 border-l-red-500">
          <div className="flex items-center gap-2 mb-1"><TrendingDown className="w-4 h-4 text-red-600"/><p className="text-xs text-gray-500 uppercase tracking-wide">This Month Expenses</p></div>
          <p className="text-xl font-bold text-gray-900">{formatPKR(financial.thisMonthExp)}</p>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 border-l-4 border-l-blue-500">
          <div className="flex items-center gap-2 mb-1"><DollarSign className="w-4 h-4 text-blue-600"/><p className="text-xs text-gray-500 uppercase tracking-wide">Net Profit</p></div>
          <p className={`text-xl font-bold ${financial.thisMonthRev - financial.thisMonthExp >= 0 ? 'text-gray-900' : 'text-red-600'}`}>
            {formatPKR(financial.thisMonthRev - financial.thisMonthExp)}
          </p>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 border-l-4 border-l-purple-500">
          <div className="flex items-center gap-2 mb-1"><Car className="w-4 h-4 text-purple-600"/><p className="text-xs text-gray-500 uppercase tracking-wide">Fleet Utilization</p></div>
          <p className="text-xl font-bold text-gray-900">
            {kpi.totalVehicles > 0 ? Math.round((kpi.rentedVehicles / kpi.totalVehicles) * 100) : 0}%
          </p>
          <p className="text-xs text-gray-400 mt-1">{kpi.rentedVehicles} of {kpi.totalVehicles} vehicles</p>
        </div>
      </div>

      {/* Recent Bookings + Fleet Pie */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="lg:col-span-3 bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <h2 className="font-semibold text-gray-800">Recent Bookings</h2>
            <Link href="/bookings" className="text-sm text-blue-600 hover:underline">View all</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">Code</th>
                  <th className="px-4 py-3 text-left">Customer</th>
                  <th className="px-4 py-3 text-left">Vehicle</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {recentBookings?.map((b: any) => (
                  <tr key={b.id} className="hover:bg-gray-50 transition cursor-pointer" onClick={() => window.location.href = `/bookings/${b.id}`}>
                    <td className="px-4 py-3 font-mono text-blue-600 font-medium text-xs">{b.bookingCode}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-800">{b.customer?.fullName}</p>
                      <p className="text-xs text-gray-400">{b.customer?.phone}</p>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{b.vehicle?.make} {b.vehicle?.model}</td>
                    <td className="px-4 py-3 text-right font-medium">{formatPKR(b.totalAmount)}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`text-xs px-2 py-1 rounded-full font-medium ${badgeClass[b.status] || 'bg-gray-100 text-gray-600'}`}>{b.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <h2 className="font-semibold text-gray-800 mb-4">Fleet Status</h2>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={fleetPieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                {fleetPieData.map((entry, i) => <Cell key={i} fill={entry.color}/>)}
              </Pie>
              <Tooltip formatter={(v) => [v, '']}/>
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-2 mt-2">
            {fleetPieData.map(({ name, value, color }) => (
              <div key={name} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: color }}/>
                  <span className="text-gray-600">{name}</span>
                </div>
                <span className="font-semibold text-gray-800">{value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Revenue Chart */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <h2 className="font-semibold text-gray-800 mb-4">Monthly Revenue (Last 6 Months)</h2>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={monthlyRevenue} margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
            <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#6b7280' }}/>
            <YAxis tick={{ fontSize: 12, fill: '#6b7280' }} tickFormatter={(v) => `${(v/1000).toFixed(0)}k`}/>
            <Tooltip formatter={(v: any) => [formatPKR(v), 'Revenue']}/>
            <Bar dataKey="revenue" fill="#2563eb" radius={[4,4,0,0]}/>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-8 w-48 bg-gray-200 rounded"/>
      <div className="grid grid-cols-6 gap-4">{Array(6).fill(0).map((_,i)=><div key={i} className="h-28 bg-gray-200 rounded-xl"/>)}</div>
      <div className="grid grid-cols-4 gap-4">{Array(4).fill(0).map((_,i)=><div key={i} className="h-20 bg-gray-200 rounded-xl"/>)}</div>
      <div className="grid grid-cols-5 gap-4">
        <div className="col-span-3 h-64 bg-gray-200 rounded-xl"/>
        <div className="col-span-2 h-64 bg-gray-200 rounded-xl"/>
      </div>
    </div>
  )
}
