'use client'
import { useState, useEffect, useCallback } from 'react'
import { FileText, Download, Printer, Search, Plus } from 'lucide-react'
import { formatPKR, formatDate } from '@/lib/utils'
import Link from 'next/link'
import { toast } from 'sonner'
import { ActionDialog } from '@/components/shared/ActionDialog'

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']

export default function BookingsPage() {
  const now = new Date()
  const [month,  setMonth]  = useState(now.getMonth() + 1)
  const [year,   setYear]   = useState(now.getFullYear())
  const [status, setStatus] = useState('All')
  const [search, setSearch] = useState('')
  const [bookings, setBookings] = useState<any[]>([])
  const [loading, setLoading]  = useState(true)
  const [page, setPage]       = useState(1)
  const [pending, setPending] = useState<{id:number;action:string}|null>(null)
  const PER_PAGE = 15

  const fetchBookings = useCallback(() => {
    setLoading(true)
    const q = new URLSearchParams({ month: String(month), year: String(year), status, search })
    fetch(`/api/bookings?${q}`)
      .then(r => r.json())
      .then(d => { setBookings(Array.isArray(d?.data) ? d.data : []); setLoading(false); setPage(1) })
      .catch(() => { setBookings([]); setLoading(false) })
  }, [month, year, status, search])

  useEffect(() => {
    const t = setTimeout(fetchBookings, search ? 400 : 0)
    return () => clearTimeout(t)
  }, [fetchBookings])

  const filtered = Array.isArray(bookings) ? bookings.filter(b =>
    !search ||
    b.bookingCode?.toLowerCase().includes(search.toLowerCase()) ||
    b.customer?.fullName?.toLowerCase().includes(search.toLowerCase())
  ) : []
  const paged   = filtered.slice((page-1)*PER_PAGE, page*PER_PAGE)
  const pages   = Math.ceil(filtered.length / PER_PAGE)
  const totalRevenue = filtered.reduce((s, b) => s + Number(b.totalAmount), 0)
  const verifiedCollections=filtered.reduce((s,b)=>s+(b.payment?.PaymentTransactions||[]).filter((x:any)=>x.status==='Verified'&&x.type==='Payment').reduce((n:number,x:any)=>n+Number(x.amount),0),0)
  const paidCount    = filtered.filter(b => b.payment?.status === 'Paid').length
  const unpaidCount  = filtered.filter(b => b.payment?.status === 'Unpaid').length
  const act=async(id:number,action:string)=>{const r=await fetch(`/api/admin/bookings/${id}/action`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action})});if(!r.ok){toast.error((await r.json()).error);return}toast.success('Booking updated');fetchBookings()}

  const statusBadge: Record<string,string> = {
    Confirmed:'bg-green-100 text-green-700', Unconfirmed:'bg-amber-100 text-amber-700',
    Cancelled:'bg-red-100 text-red-700',     Completed:'bg-gray-100 text-gray-600',
    Paid:'bg-green-100 text-green-700',      Unpaid:'bg-red-100 text-red-700',
    Partial:'bg-amber-100 text-amber-700',
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Bookings</h1>
          <p className="text-sm text-gray-500">Monthly Collection Report</p>
        </div>
        <Link href="/bookings/new"
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium">
          <Plus className="w-4 h-4"/> New Booking
        </Link>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
        <div className="flex flex-wrap gap-3 items-end">
          <div>
            <label className="block text-xs text-gray-500 mb-1 font-medium">Month</label>
            <select value={month} onChange={e => setMonth(+e.target.value)}
              className="text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white">
              {MONTHS.map((m,i) => <option key={m} value={i+1}>{m}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1 font-medium">Year</label>
            <select value={year} onChange={e => setYear(+e.target.value)}
              className="text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white">
              {[2022,2023,2024,2025,2026].map(y => <option key={y}>{y}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1 font-medium">Status</label>
            <select value={status} onChange={e => setStatus(e.target.value)}
              className="text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white">
              {['All','Requested','Approved','DriverPending','ReadyForCheckout','CheckedOut','ReturnPending','Completed','Rejected','Cancelled','Confirmed','Unconfirmed'].map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div className="flex-1 min-w-48">
            <label className="block text-xs text-gray-500 mb-1 font-medium">Search</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"/>
              <input value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search by booking ID or customer..."
                className="pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-blue-500"/>
            </div>
          </div>
          <div className="flex gap-2 ml-auto">
            <button onClick={() => window.print()}
              className="flex items-center gap-2 px-3 py-2 border border-gray-200 text-gray-600 hover:bg-gray-50 rounded-lg text-sm transition">
              <Printer className="w-4 h-4"/> Print
            </button>
          </div>
        </div>
      </div>

      {/* Summary tiles */}
      <div className="grid grid-cols-2 xl:grid-cols-5 gap-3">
        {[
          { label: 'Total Bookings',  value: filtered.length,        color: 'text-blue-600'  },
          { label: 'Booking Value',   value: formatPKR(totalRevenue), color: 'text-blue-600' },
          { label: 'Verified Collections', value: formatPKR(verifiedCollections), color: 'text-green-600' },
          { label: 'Paid',            value: paidCount,              color: 'text-green-600' },
          { label: 'Unpaid',          value: unpaidCount,            color: 'text-red-600'   },
        ].map(({ label, value, color }) => (
          <div key={label} className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <p className="text-xs text-gray-500 mb-1">{label}</p>
            <p className={`text-xl font-bold ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      {/* Table — Nizi Solutions exact layout */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-blue-600 text-white text-xs uppercase">
                {['#','Booking ID','Customer Name','Vehicle','Contact','Payment Method','Rent (PKR)','Rent Date','Pay Status','Booking Status','Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                Array(8).fill(0).map((_,i) => (
                  <tr key={i}><td colSpan={11} className="px-4 py-3"><div className="h-4 bg-gray-100 rounded animate-pulse"/></td></tr>
                ))
              ) : paged.length === 0 ? (
                <tr><td colSpan={11} className="text-center py-16 text-gray-400">No bookings found for selected period</td></tr>
              ) : paged.map((b, i) => (
                <tr key={b.id} className={`hover:bg-blue-50 transition ${i%2===1?'bg-gray-50/50':''}`}>
                  <td className="px-4 py-3 text-gray-400 text-xs">{(page-1)*PER_PAGE+i+1}</td>
                  <td className="px-4 py-3">
                    <span className="font-mono text-blue-600 font-semibold text-xs bg-blue-50 px-2 py-0.5 rounded">
                      {b.bookingCode}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium text-gray-900 whitespace-nowrap">{b.customer?.fullName}</td>
                  <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                    {b.vehicle?.make} {b.vehicle?.model}<br/>
                    <span className="text-xs text-gray-400 font-mono">{b.vehicle?.registrationNumber}</span>
                  </td>
                  <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{b.customer?.phone}</td>
                  <td className="px-4 py-3 text-gray-600">{b.payment?.paymentMethod || '—'}</td>
                  <td className="px-4 py-3 font-semibold text-gray-900 whitespace-nowrap">{Number(b.totalAmount).toLocaleString()}</td>
                  <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{formatDate(b.startDate)}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${statusBadge[b.payment?.status || 'Unpaid']}`}>
                      {b.payment?.status || 'Unpaid'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${statusBadge[b.status]}`}>
                      {b.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2 whitespace-nowrap"><Link href={`/bookings/${b.id}`} className="text-blue-600 hover:underline text-xs font-medium">View</Link>{['Requested','Unconfirmed'].includes(b.status)&&<><button onClick={()=>setPending({id:b.id,action:'approve'})} className="text-green-700 text-xs font-semibold">Approve</button><button onClick={()=>setPending({id:b.id,action:'reject'})} className="text-red-700 text-xs font-semibold">Reject</button></>}{['Approved','ReadyForCheckout','Confirmed'].includes(b.status)&&<button onClick={()=>setPending({id:b.id,action:'checkout'})} className="text-indigo-700 text-xs font-semibold">Checkout</button>}{b.status==='CheckedOut'&&<button onClick={()=>setPending({id:b.id,action:'authorizeReturn'})} className="text-orange-700 text-xs font-semibold">Return</button>}</div>
                  </td>
                </tr>
              ))}
            </tbody>
            {!loading && paged.length > 0 && (
              <tfoot>
                <tr className="bg-gray-50 border-t-2 border-gray-200 font-semibold">
                  <td colSpan={6} className="px-4 py-3 text-sm text-gray-600">
                    Showing {paged.length} of {filtered.length} bookings
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-900">{Number(totalRevenue).toLocaleString()}</td>
                  <td colSpan={4}/>
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        {pages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100">
            <p className="text-xs text-gray-500">Page {page} of {pages}</p>
            <div className="flex gap-1">
              <button disabled={page===1} onClick={() => setPage(p=>p-1)}
                className="px-3 py-1.5 text-xs border border-gray-200 rounded-lg disabled:opacity-40 hover:bg-gray-50">Prev</button>
              {Array.from({length:pages},(_,i)=>i+1).map(p=>(
                <button key={p} onClick={() => setPage(p)}
                  className={`px-3 py-1.5 text-xs border rounded-lg ${page===p?'bg-blue-600 text-white border-blue-600':'border-gray-200 hover:bg-gray-50'}`}>{p}</button>
              ))}
              <button disabled={page===pages} onClick={() => setPage(p=>p+1)}
                className="px-3 py-1.5 text-xs border border-gray-200 rounded-lg disabled:opacity-40 hover:bg-gray-50">Next</button>
            </div>
          </div>
        )}
      </div>
      <ActionDialog open={!!pending} title={`${pending?.action || ''} booking`} description="The server will enforce payment, scheduling and safety requirements." confirmLabel="Confirm" tone={pending?.action==='reject'?'danger':'primary'} onCancel={()=>setPending(null)} onSubmit={async()=>{const current=pending;setPending(null);if(current)await act(current.id,current.action)}} />
    </div>
  )
}
