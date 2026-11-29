'use client'
import { useEffect, useState } from 'react'
import { AlertTriangle, Phone } from 'lucide-react'
import { formatPKR, formatDate } from '@/lib/utils'

export default function OverdueReport() {
  const [overdues, setOverdues] = useState<any[]>([])
  const [loading, setLoading]  = useState(true)

  useEffect(() => {
    fetch('/api/reports/overdue')
      .then(r => r.json())
      .then(d => { setOverdues(d); setLoading(false) })
  }, [])

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center">
          <AlertTriangle className="w-5 h-5 text-red-600" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Overdue Rentals</h1>
          <p className="text-sm text-gray-500">Vehicles past their return date</p>
        </div>
      </div>

      {overdues.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0" />
          <p className="text-red-700 text-sm font-medium">{overdues.length} rentals are overdue. Contact customers immediately.</p>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-red-600 text-white text-xs uppercase">
              {['Booking ID','Customer','Contact','Vehicle','End Date','Days Overdue','Amount','Pay Status','Action'].map(h => (
                <th key={h} className="px-4 py-3 text-left whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {loading
              ? <tr><td colSpan={9} className="text-center py-10 text-gray-400">Loading...</td></tr>
              : overdues.length === 0
              ? <tr><td colSpan={9} className="text-center py-16 text-gray-400">No overdue rentals 🎉</td></tr>
              : overdues.map((b: any) => (
                  <tr key={b.id} className="hover:bg-red-50 transition">
                    <td className="px-4 py-3 font-mono text-blue-600 font-semibold text-xs">{b.bookingCode}</td>
                    <td className="px-4 py-3 font-medium">{b.customer?.fullName}</td>
                    <td className="px-4 py-3 text-gray-600">{b.customer?.phone}</td>
                    <td className="px-4 py-3 text-gray-600">{b.vehicle?.make} {b.vehicle?.model}</td>
                    <td className="px-4 py-3 text-gray-600">{formatDate(b.endDate)}</td>
                    <td className="px-4 py-3">
                      <span className="bg-red-100 text-red-700 text-xs px-2.5 py-1 rounded-full font-bold">
                        {Math.ceil((Date.now() - new Date(b.endDate).getTime()) / 86400000)} days
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold">{formatPKR(b.totalAmount)}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-1 rounded-full font-medium ${b.payment?.status === 'Paid' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {b.payment?.status || 'Unpaid'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <a href={`tel:${b.customer?.phone}`} className="flex items-center gap-1 text-xs text-blue-600 hover:underline">
                        <Phone className="w-3 h-3" /> Call
                      </a>
                    </td>
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
