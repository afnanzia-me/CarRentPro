'use client'

import { useState, useEffect, useCallback } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton'
import { useToast } from '@/hooks/useToast'
import { formatPKR, formatDate, formatBookingCode } from '@/lib/utils'
import { RotateCcw, CheckCircle, AlertTriangle } from 'lucide-react'

export default function ReturnsPage() {
  const toast = useToast()
  const [returns, setReturns] = useState<any[]>([])
  const [overdueBookings, setOverdueBookings] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [returnModal, setReturnModal] = useState<any>(null)
  const [returnDate, setReturnDate] = useState('')
  const [damageCharge, setDamageCharge] = useState('0')
  const [vehicleCondition, setVehicleCondition] = useState('Good')
  const [fuelLevel, setFuelLevel] = useState('Full')
  const [notes, setNotes] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const fetchData = useCallback(async () => {
    setIsLoading(true)
    const [rRes, bRes] = await Promise.all([
      fetch('/api/returns?pageSize=20'),
      fetch('/api/bookings?status=Confirmed&pageSize=100&noFilter=true'),
    ])
    const rJson = await rRes.json()
    const bJson = await bRes.json()
    setReturns(rJson.data ?? [])
    const now = new Date()
    setOverdueBookings((bJson.data ?? []).filter((b: any) => new Date(b.endDate) < now))
    setIsLoading(false)
  }, [])

  useEffect(() => { fetchData() }, [fetchData])

  const handleReturn = async () => {
    if (!returnModal || !returnDate) return
    setIsSubmitting(true)
    const res = await fetch('/api/returns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bookingId:        returnModal.id,
        returnDate,
        damageCharge:     Number(damageCharge),
        vehicleCondition,
        fuelLevelIn:      fuelLevel,
        notes,
      }),
    })
    setIsSubmitting(false)
    if (res.ok) {
      const json = await res.json()
      const msg = json.lateFee > 0 ? `Returned. Late fee: ${formatPKR(json.lateFee)}` : 'Vehicle returned successfully'
      toast.success(msg)
      setReturnModal(null)
      setDamageCharge('0'); setVehicleCondition('Good'); setFuelLevel('Full'); setNotes('')
      fetchData()
    } else {
      toast.error('Failed to process return')
    }
  }

  return (
    <div className="page-wrapper">
      <PageHeader
        title="Vehicle Returns"
        subtitle="Process returns and view return history"
        breadcrumbs={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'Returns' }]}
      />

      {/* Overdue Alert */}
      {overdueBookings.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-5 flex items-start gap-3">
          <AlertTriangle size={20} className="text-red-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-red-700 text-sm">{overdueBookings.length} Overdue Booking{overdueBookings.length > 1 ? 's' : ''}</p>
            <p className="text-xs text-red-500 mt-0.5">These vehicles have passed their return date</p>
            <div className="flex flex-wrap gap-2 mt-2">
              {overdueBookings.map((b) => (
                <button key={b.id} onClick={() => { setReturnModal(b); setReturnDate(new Date().toISOString().split('T')[0]) }}
                  className="text-xs bg-red-100 text-red-700 px-3 py-1 rounded-full hover:bg-red-200 transition-colors font-medium flex items-center gap-1">
                  <RotateCcw size={11} /> {b.bookingCode} — {b.customer?.fullName}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Return History */}
      <h2 className="text-sm font-semibold text-gray-700 mb-3">Return History</h2>
      {isLoading ? <LoadingSkeleton rows={8} /> : (
        <div className="card p-0 overflow-hidden">
          <table className="data-table">
            <thead><tr><th>Booking</th><th>Customer</th><th>Vehicle</th><th>Return Date</th><th>Fuel</th><th>Damage Charge</th><th>Status</th></tr></thead>
            <tbody>
              {returns.length === 0
                ? <tr><td colSpan={7} className="text-center py-12 text-gray-400">No returns yet</td></tr>
                : returns.map((r) => (
                  <tr key={r.id}>
                    <td className="font-mono text-xs text-blue-600">{r.booking?.bookingCode}</td>
                    <td className="font-medium text-sm">{r.booking?.customer?.fullName}</td>
                    <td className="text-sm">{r.booking?.vehicle?.make} {r.booking?.vehicle?.model} <span className="text-gray-400 text-xs">· {r.booking?.vehicle?.registrationNumber}</span></td>
                    <td className="text-sm">{formatDate(r.returnDate)}</td>
                    <td><span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{r.fuelLevel ?? '—'}</span></td>
                    <td className={`font-medium text-sm ${Number(r.damageCharge) > 0 ? 'text-red-600' : 'text-gray-400'}`}>
                      {Number(r.damageCharge) > 0 ? formatPKR(Number(r.damageCharge)) : '—'}
                    </td>
                    <td><div className="flex items-center gap-1 text-xs text-green-600 font-medium"><CheckCircle size={12} />Completed</div></td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Return Modal */}
      {returnModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setReturnModal(null)} />
          <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-md mx-4 p-6 animate-fade-in">
            <h3 className="font-bold text-gray-900 text-lg mb-1">Process Return</h3>
            <p className="text-sm text-gray-500 mb-4">{returnModal.bookingCode} · {returnModal.customer?.fullName} · {returnModal.vehicle?.make} {returnModal.vehicle?.model}</p>
            <div className="space-y-4">
              <div>
                <label className="form-label">Return Date *</label>
                <input type="date" value={returnDate} onChange={e => setReturnDate(e.target.value)} className="form-input" />
              </div>
              <div>
                <label className="form-label">Vehicle Condition</label>
                <select value={vehicleCondition} onChange={e => setVehicleCondition(e.target.value)} className="form-input">
                  {['Excellent','Good','Fair','Damaged'].map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">Fuel Level at Return</label>
                <select value={fuelLevel} onChange={e => setFuelLevel(e.target.value)} className="form-input">
                  {['Full','3/4','1/2','1/4','Empty'].map(f => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">Damage Charge (PKR)</label>
                <input type="number" value={damageCharge} onChange={e => setDamageCharge(e.target.value)} className="form-input" min="0" />
              </div>
              <div>
                <label className="form-label">Notes</label>
                <textarea value={notes} onChange={e => setNotes(e.target.value)} className="form-input" rows={2} placeholder="Additional notes about the return..." />
              </div>
            </div>
            <div className="flex gap-3 mt-5 justify-end">
              <button onClick={() => setReturnModal(null)} className="btn btn-secondary">Cancel</button>
              <button onClick={handleReturn} disabled={isSubmitting || !returnDate} className="btn btn-success">
                {isSubmitting ? 'Processing...' : 'Confirm Return'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
