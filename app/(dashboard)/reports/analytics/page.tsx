'use client'
import { useState, useEffect } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton'
import { formatPKR } from '@/lib/utils'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend } from 'recharts'
import { TrendingUp, TrendingDown, DollarSign, Car } from 'lucide-react'

export default function AnalyticsPage() {
  const [data,    setData]    = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/reports/analytics')
      .then(res => res.json())
      .then(json => { setData(json.data); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  if (loading) return <div className="page-wrapper"><LoadingSkeleton rows={10} /></div>

  const { monthlyData = [], fleetUtilization = [] } = data ?? {}

  const totalRevenue  = monthlyData.reduce((s: number, d: any) => s + d.revenue,  0)
  const totalExpenses = monthlyData.reduce((s: number, d: any) => s + d.expenses, 0)
  const totalProfit   = totalRevenue - totalExpenses
  const topVehicles   = [...fleetUtilization].sort((a, b) => b._count?.bookings - a._count?.bookings).slice(0, 10)

  return (
    <div className="page-wrapper">
      <PageHeader title="Analytics" subtitle="12-month business performance overview"
        breadcrumbs={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'Reports', href: '#' }, { label: 'Analytics' }]}
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="kpi-card">
          <div className="kpi-icon bg-green-100"><TrendingUp size={22} className="text-green-600"/></div>
          <div><p className="text-xs text-gray-500">12-Month Revenue</p><p className="text-xl font-bold">{formatPKR(totalRevenue)}</p></div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon bg-red-100"><TrendingDown size={22} className="text-red-600"/></div>
          <div><p className="text-xs text-gray-500">12-Month Expenses</p><p className="text-xl font-bold">{formatPKR(totalExpenses)}</p></div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon bg-blue-100"><DollarSign size={22} className="text-blue-600"/></div>
          <div><p className="text-xs text-gray-500">Net Profit</p><p className={`text-xl font-bold ${totalProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>{formatPKR(totalProfit)}</p></div>
        </div>
      </div>

      <div className="card mb-6">
        <h2 className="font-semibold text-gray-800 mb-4">Monthly Revenue &amp; Expenses (12 Months)</h2>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={monthlyData} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
            <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#6b7280' }}/>
            <YAxis tick={{ fontSize: 12, fill: '#6b7280' }} tickFormatter={(v: number) => `${(v/1000).toFixed(0)}k`}/>
            <Tooltip formatter={(v: any) => [formatPKR(v), '']}/>
            <Legend />
            <Line type="monotone" dataKey="revenue"  stroke="#2563eb" strokeWidth={2} name="Revenue"  dot={{ r: 3 }}/>
            <Line type="monotone" dataKey="expenses" stroke="#ef4444" strokeWidth={2} name="Expenses" dot={{ r: 3 }}/>
            <Line type="monotone" dataKey="profit"   stroke="#16a34a" strokeWidth={2} name="Profit"   dot={{ r: 3 }} strokeDasharray="5 5"/>
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="card">
        <h2 className="font-semibold text-gray-800 mb-4">Top Performing Vehicles by Bookings</h2>
        <div className="grid gap-2">
          {topVehicles.length === 0
            ? <p className="text-sm text-gray-400 text-center py-8">No vehicle booking data</p>
            : topVehicles.map((v: any) => {
                const maxBookings = topVehicles[0]?._count?.bookings || 1
                const pct = (v._count?.bookings / maxBookings) * 100
                return (
                  <div key={v.id} className="flex items-center gap-3">
                    <Car size={14} className="text-gray-400 flex-shrink-0"/>
                    <div className="w-40 text-xs text-gray-700 truncate">{v.make} {v.model}</div>
                    <div className="text-[11px] font-mono text-gray-400 w-24 truncate">{v.registrationNumber}</div>
                    <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-500 rounded-full" style={{ width: `${pct}%` }}/>
                    </div>
                    <div className="w-8 text-xs text-gray-600 text-right">{v._count?.bookings}</div>
                  </div>
                )
              })}
        </div>
      </div>
    </div>
  )
}
