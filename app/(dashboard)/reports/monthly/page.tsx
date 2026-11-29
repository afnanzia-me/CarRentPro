'use client'
import { useState, useEffect } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { formatPKR } from '@/lib/utils'
import { Printer, BarChart2 } from 'lucide-react'

const currentYear = new Date().getFullYear()
const YEARS = Array.from({ length: 5 }, (_, i) => currentYear - i)

export default function MonthlyReportPage() {
  const [data,    setData]    = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [month,   setMonth]   = useState(new Date().getMonth() + 1)
  const [year,    setYear]    = useState(currentYear)

  useEffect(() => {
    setLoading(true)
    fetch(`/api/reports/monthly?month=${month}&year=${year}`)
      .then(res => res.json())
      .then(json => { setData(json.data); setLoading(false) })
      .catch(() => setLoading(false))
  }, [month, year])

  return (
    <div className="page-wrapper">
      <PageHeader title="Monthly Report" subtitle="Financial and operational overview"
        breadcrumbs={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'Reports', href: '#' }, { label: 'Monthly' }]}
        actions={
          <div className="flex gap-2">
            <button onClick={() => window.print()} className="btn btn-secondary"><Printer size={16}/> Print</button>
          </div>
        }
      />

      <div className="card mb-6 p-4 flex gap-4 items-center bg-gray-50/50">
        <select value={month} onChange={e => setMonth(Number(e.target.value))} className="form-input w-40">
          {Array.from({ length: 12 }, (_, i) => (
            <option key={i + 1} value={i + 1}>
              {new Date(0, i).toLocaleString('default', { month: 'long' })}
            </option>
          ))}
        </select>
        <select value={year} onChange={e => setYear(Number(e.target.value))} className="form-input w-32">
          {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="text-center py-10 text-gray-500">Generating report...</div>
      ) : !data ? (
        <div className="text-center py-10 text-gray-400">No data available for this period</div>
      ) : (
        <div className="space-y-6 animate-fade-in">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="card bg-blue-600 text-white"><p className="text-blue-100 text-sm">Revenue</p><p className="text-2xl font-bold mt-1">{formatPKR(data.totalRevenue)}</p></div>
            <div className="card bg-red-500 text-white"><p className="text-red-100 text-sm">Expenses</p><p className="text-2xl font-bold mt-1">{formatPKR(data.totalExpenses)}</p></div>
            <div className="card bg-emerald-500 text-white"><p className="text-emerald-100 text-sm">Net Profit</p><p className="text-2xl font-bold mt-1">{formatPKR(data.netProfit)}</p></div>
            <div className="card bg-indigo-600 text-white"><p className="text-indigo-100 text-sm">Bookings</p><p className="text-2xl font-bold mt-1">{data.totalBookings}</p></div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="card p-0 overflow-hidden">
              <div className="p-4 border-b border-gray-100 bg-gray-50/50">
                <h3 className="font-semibold flex items-center gap-2"><BarChart2 size={16}/> Performance Metrics</h3>
              </div>
              <div className="p-4 space-y-4">
                <div className="flex justify-between items-center"><span className="text-gray-600">Completed Bookings</span><span className="font-medium">{data.completedBookings}</span></div>
                <div className="flex justify-between items-center"><span className="text-gray-600">Cancelled Bookings</span><span className="font-medium text-red-600">{data.cancelledBookings}</span></div>
                <div className="flex justify-between items-center"><span className="text-gray-600">New Customers</span><span className="font-medium text-emerald-600">+{data.newCustomers}</span></div>
                <div className="flex justify-between items-center"><span className="text-gray-600">Payment Transactions</span><span className="font-medium">{data.payments?.count ?? 0}</span></div>
              </div>
            </div>

            <div className="card p-0 overflow-hidden">
              <div className="p-4 border-b border-gray-100 bg-gray-50/50">
                <h3 className="font-semibold flex items-center gap-2"><BarChart2 size={16}/> Expense Breakdown</h3>
              </div>
              <div className="p-4 space-y-3">
                {!data.expenses || data.expenses.length === 0
                  ? <p className="text-sm text-gray-500 text-center">No expenses this month</p>
                  : Array.from(new Set(data.expenses.map((e: any) => e.category))).map((cat: any) => {
                      const sum = data.expenses.filter((e: any) => e.category === cat).reduce((s: number, e: any) => s + Number(e.amount), 0)
                      const pct = data.totalExpenses > 0 ? (sum / data.totalExpenses) * 100 : 0
                      return (
                        <div key={cat}>
                          <div className="flex justify-between items-center text-sm mb-1">
                            <span>{cat}</span><span className="font-medium">{formatPKR(sum)}</span>
                          </div>
                          <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                            <div className="h-full bg-red-400" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      )
                    })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
