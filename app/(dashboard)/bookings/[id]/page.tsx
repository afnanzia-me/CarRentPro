'use client'
import { useState, useEffect, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, CheckCircle, XCircle, Car, User, CreditCard, Clock, Printer, RotateCcw, TrendingUp, Loader2, AlertTriangle } from 'lucide-react'
import Link from 'next/link'
import { formatPKR, formatDate, formatDateTime, daysBetween } from '@/lib/utils'
import { useToast } from '@/hooks/useToast'
import { ActionDialog } from '@/components/shared/ActionDialog'

const FUEL_LEVELS = ['Full', '3/4', '1/2', '1/4', 'Empty']
const CONDITIONS   = ['Excellent', 'Good', 'Fair', 'Damaged']

export default function BookingDetailPage() {
  const { id }    = useParams<{ id: string }>()
  const router    = useRouter()
  const toast     = useToast()
  const [booking, setBooking] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [showReturn, setShowReturn] = useState(false)
  const [returnForm, setReturnForm] = useState({
    returnDate: new Date().toISOString().split('T')[0],
    fuelLevelIn: 'Full', vehicleCondition: 'Good', damageCharge: '', odometerIn: '', notes: '',
  })
  const [processingReturn, setProcessingReturn] = useState(false)
  const [showPayment, setShowPayment]   = useState(false)
  const [payAmount,   setPayAmount]     = useState('')
  const [payMethod,   setPayMethod]     = useState('Cash')
  const [processingPay, setProcessingPay] = useState(false)
  const [logs, setLogs] = useState<any[]>([])
  const [pendingStatus, setPendingStatus] = useState<string|null>(null)

  const fetchBooking = useCallback(async () => {
    const r = await fetch(`/api/bookings/${id}`)
    const d = await r.json()
    setBooking(d)
    setLoading(false)
    // Fetch audit logs
    fetch(`/api/bookings/${id}/logs`).then(r => r.json()).then(d => setLogs(Array.isArray(d?.data) ? d.data : [])).catch(()=>{})
  }, [id])

  useEffect(() => { fetchBooking() }, [fetchBooking])

  // Auto-calculate late fee preview
  const lateDaysPreview = returnForm.returnDate && booking
    ? Math.max(0, daysBetween(booking.endDate, returnForm.returnDate))
    : 0
  const lateFeePreview = lateDaysPreview * Number(booking?.vehicle?.dailyRate || 0)
  const amountPaid     = Number(booking?.payment?.amountPaid || 0)
  const totalBase      = Number(booking?.totalAmount || 0)
  const totalWithFees  = totalBase + lateFeePreview + Number(returnForm.damageCharge || 0)
  const outstanding    = Math.max(0, totalWithFees - amountPaid)

  const handleStatusChange = async (status: string) => {
    const r = await fetch(`/api/bookings/${id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    if (r.ok) { toast.success(`Booking ${status}`); fetchBooking() }
    else toast.error('Failed to update status')
  }

  const handleReturn = async () => {
    setProcessingReturn(true)
    const r = await fetch('/api/returns', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bookingId:        Number(id),
        returnDate:       returnForm.returnDate,
        fuelLevelOut:     booking?.vehicle?.fuelLevelOut || 'Full',
        fuelLevelIn:      returnForm.fuelLevelIn,
        vehicleCondition: returnForm.vehicleCondition,
        damageCharge:     Number(returnForm.damageCharge || 0),
        odometerIn:       returnForm.odometerIn ? Number(returnForm.odometerIn) : null,
        notes:            returnForm.notes,
      }),
    })
    const d = await r.json()
    setProcessingReturn(false)
    if (r.ok) {
      toast.success('Return processed successfully!')
      setShowReturn(false)
      fetchBooking()
    } else toast.error(d.error || 'Failed to process return')
  }

  const handlePayment = async () => {
    if (!payAmount || Number(payAmount) <= 0) { toast.error('Enter a valid amount'); return }
    setProcessingPay(true)
    const r = await fetch('/api/payments', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bookingId: Number(id), amount: Number(payAmount), method: payMethod }),
    })
    const d = await r.json()
    setProcessingPay(false)
    if (r.ok) {
      toast.success(`₨${Number(payAmount).toLocaleString()} recorded`)
      setShowPayment(false)
      setPayAmount('')
      fetchBooking()
    } else toast.error(d.error || 'Failed to record payment')
  }

  const handlePrint = () => {
    const w = window.open('', '_blank')
    if (!w || !booking) return
    w.document.write(`
      <html><head><title>Receipt - ${booking.bookingCode}</title>
      <style>body{font-family:Arial,sans-serif;padding:20px;max-width:600px;margin:auto}
      h1{color:#1e3a5f;border-bottom:2px solid #1e3a5f;padding-bottom:8px}
      table{width:100%;border-collapse:collapse;margin:12px 0}
      td{padding:6px 4px;font-size:14px}td:last-child{text-align:right;font-weight:bold}
      .total{font-size:16px;color:#1e3a5f}.footer{margin-top:40px;text-align:center;color:#888;font-size:12px}
      </style></head><body>
      <h1>CarRent Pro — Rental Receipt</h1>
      <table><tr><td>Booking Code</td><td>${booking.bookingCode}</td></tr>
      <tr><td>Customer</td><td>${booking.customer?.fullName}</td></tr>
      <tr><td>Phone</td><td>${booking.customer?.phone}</td></tr>
      <tr><td>CNIC</td><td>${booking.customer?.cnic}</td></tr>
      <tr><td>Vehicle</td><td>${booking.vehicle?.make} ${booking.vehicle?.model} (${booking.vehicle?.registrationNumber})</td></tr>
      <tr><td>Pickup Date</td><td>${formatDate(booking.startDate)}</td></tr>
      <tr><td>Return Date</td><td>${formatDate(booking.endDate)}</td></tr>
      <tr><td>Duration</td><td>${booking.totalDays} day(s)</td></tr>
      <tr><td>Daily Rate</td><td>${formatPKR(booking.vehicle?.dailyRate)}</td></tr>
      <tr><td>Security Deposit</td><td>${booking.securityDeposit ? formatPKR(booking.securityDeposit) : '—'}</td></tr>
      <tr class="total"><td><strong>Total Amount</strong></td><td><strong>${formatPKR(booking.totalAmount)}</strong></td></tr>
      <tr><td>Amount Paid</td><td>${formatPKR(booking.payment?.amountPaid)}</td></tr>
      <tr><td>Payment Status</td><td>${booking.payment?.status || 'Unpaid'}</td></tr>
      </table>
      <p style="margin-top:30px">Staff Signature: ________________________</p>
      <p>Customer Signature: ________________________</p>
      <div class="footer">Thank you for choosing CarRent Pro · Printed on ${new Date().toLocaleString()}</div>
      </body></html>
    `)
    w.document.close()
    w.print()
  }

  if (loading) return <div className="space-y-4 animate-pulse">{Array(4).fill(0).map((_,i)=><div key={i} className="h-24 bg-gray-200 rounded-xl"/>)}</div>
  if (!booking) return <div className="text-center py-20"><p className="text-gray-500">Booking not found</p><Link href="/bookings" className="text-blue-600 hover:underline text-sm block mt-2">← Back</Link></div>

  const statusColors: Record<string,string> = {
    Confirmed:'bg-green-100 text-green-700', Unconfirmed:'bg-amber-100 text-amber-700',
    Cancelled:'bg-red-100 text-red-700', Completed:'bg-gray-100 text-gray-600'
  }
  const payColors: Record<string,string> = {
    Paid:'bg-green-100 text-green-700', Partial:'bg-amber-100 text-amber-700', Unpaid:'bg-red-100 text-red-700'
  }

  const isActive    = ['Confirmed','Unconfirmed'].includes(booking.status)
  const isCompleted = booking.status === 'Completed'
  const hasReturn   = !!booking.returnRecord

  return (
    <div className="space-y-5 max-w-5xl">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <Link href="/bookings" className="p-2 hover:bg-gray-100 rounded-lg">
            <ArrowLeft className="w-5 h-5 text-gray-600"/>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-gray-900 font-mono">{booking.bookingCode}</h1>
              <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${statusColors[booking.status] || 'bg-gray-100 text-gray-600'}`}>{booking.status}</span>
              <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${payColors[booking.payment?.status] || 'bg-gray-100 text-gray-600'}`}>{booking.payment?.status || 'Unpaid'}</span>
            </div>
            <p className="text-sm text-gray-500">Created {formatDateTime(booking.createdAt)}</p>
          </div>
        </div>

        <div className="flex gap-2 flex-wrap">
          <button onClick={handlePrint} className="flex items-center gap-1.5 px-3 py-2 border border-gray-200 rounded-lg text-sm hover:bg-gray-50 text-gray-700">
            <Printer className="w-4 h-4"/>Receipt
          </button>
          {isActive && !hasReturn && (
            <>
              {booking.payment?.status !== 'Paid' && (
                <button onClick={() => setShowPayment(true)}
                  className="flex items-center gap-1.5 px-3 py-2 border border-green-200 text-green-700 rounded-lg text-sm hover:bg-green-50">
                  <TrendingUp className="w-4 h-4"/>Record Payment
                </button>
              )}
              <button onClick={() => setShowReturn(true)}
                className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
                <RotateCcw className="w-4 h-4"/>Process Return
              </button>
              <button onClick={() => setPendingStatus('Cancelled')}
                className="flex items-center gap-1.5 px-3 py-2 border border-red-200 text-red-600 rounded-lg text-sm hover:bg-red-50">
                <XCircle className="w-4 h-4"/>Cancel
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left: Customer + Vehicle */}
        <div className="space-y-4">
          <div className="card">
            <h3 className="font-semibold text-gray-700 mb-3 flex items-center gap-2 text-sm uppercase tracking-wide"><User className="w-4 h-4 text-blue-600"/>Customer</h3>
            <Link href={`/customers/${booking.customerId}`} className="block hover:bg-blue-50 rounded-lg -mx-2 px-2 py-2 transition">
              <p className="font-semibold text-gray-900">{booking.customer?.fullName}</p>
              <p className="text-sm text-gray-500">{booking.customer?.phone}</p>
              <p className="text-xs text-gray-400 font-mono mt-0.5">{booking.customer?.cnic}</p>
            </Link>
          </div>

          <div className="card">
            <h3 className="font-semibold text-gray-700 mb-3 flex items-center gap-2 text-sm uppercase tracking-wide"><Car className="w-4 h-4 text-blue-600"/>Vehicle</h3>
            <Link href={`/vehicles/${booking.vehicleId}`} className="block hover:bg-blue-50 rounded-lg -mx-2 px-2 py-2 transition">
              <p className="font-semibold text-gray-900">{booking.vehicle?.make} {booking.vehicle?.model}</p>
              <p className="text-sm text-gray-500 font-mono">{booking.vehicle?.registrationNumber}</p>
              <p className="text-xs text-gray-400">{booking.vehicle?.branch?.name}</p>
            </Link>
          </div>
        </div>

        {/* Middle: Booking details */}
        <div className="lg:col-span-2 space-y-4">
          <div className="card">
            <h3 className="font-semibold text-gray-700 mb-4 flex items-center gap-2 text-sm uppercase tracking-wide"><Clock className="w-4 h-4 text-blue-600"/>Booking Details</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {[
                { label: 'Pickup Date',   value: formatDate(booking.startDate) },
                { label: 'Return Date',   value: formatDate(booking.endDate)   },
                { label: 'Duration',      value: `${booking.totalDays} day(s)` },
                { label: 'Daily Rate',    value: formatPKR(booking.vehicle?.dailyRate) },
                { label: 'Total Amount',  value: formatPKR(booking.totalAmount) },
                { label: 'Security Dep.', value: booking.securityDeposit ? formatPKR(booking.securityDeposit) : '—' },
              ].map(({ label, value }) => (
                <div key={label} className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500 mb-0.5">{label}</p>
                  <p className="font-semibold text-gray-900 text-sm">{value}</p>
                </div>
              ))}
            </div>
            {booking.notes && (
              <div className="mt-4 p-3 bg-amber-50 rounded-lg text-sm text-amber-800">
                <strong>Notes: </strong>{booking.notes}
              </div>
            )}
          </div>

          {/* Payment */}
          <div className="card">
            <h3 className="font-semibold text-gray-700 mb-4 flex items-center gap-2 text-sm uppercase tracking-wide"><CreditCard className="w-4 h-4 text-blue-600"/>Payment</h3>
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500 mb-0.5">Total Due</p>
                <p className="font-bold text-gray-900">{formatPKR(booking.totalAmount)}</p>
              </div>
              <div className="bg-green-50 rounded-lg p-3">
                <p className="text-xs text-gray-500 mb-0.5">Amount Paid</p>
                <p className="font-bold text-green-700">{formatPKR(booking.payment?.amountPaid)}</p>
              </div>
              <div className={`rounded-lg p-3 ${outstanding > 0 ? 'bg-red-50' : 'bg-gray-50'}`}>
                <p className="text-xs text-gray-500 mb-0.5">Outstanding</p>
                <p className={`font-bold ${outstanding > 0 ? 'text-red-600' : 'text-gray-400'}`}>
                  {outstanding > 0 ? formatPKR(totalBase - amountPaid) : '—'}
                </p>
              </div>
            </div>
            <p className="text-xs text-gray-400 mt-2">Method: {booking.payment?.paymentMethod || 'Not set'}</p>
          </div>

          {/* Return record */}
          {hasReturn && (
            <div className="card border-green-200">
              <h3 className="font-semibold text-green-700 mb-3 flex items-center gap-2 text-sm uppercase tracking-wide">
                <CheckCircle className="w-4 h-4"/>Return Record
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {[
                  { label: 'Returned On',   value: formatDate(booking.returnRecord.actualReturnDate) },
                  { label: 'Condition',     value: booking.returnRecord.vehicleCondition },
                  { label: 'Late Days',     value: booking.returnRecord.lateDays > 0 ? `${booking.returnRecord.lateDays} day(s)` : 'None' },
                  { label: 'Late Fee',      value: formatPKR(booking.returnRecord.lateFee) },
                  { label: 'Damage Charge', value: formatPKR(booking.returnRecord.damageCharge ?? 0) },
                  { label: 'Fuel (In)',     value: booking.returnRecord.fuelLevelIn || '—' },
                ].map(({ label, value }) => (
                  <div key={label} className="bg-gray-50 rounded-lg p-3">
                    <p className="text-xs text-gray-500 mb-0.5">{label}</p>
                    <p className="font-semibold text-gray-900 text-sm">{value}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Audit Log */}
          {logs.length > 0 && (
            <div className="card">
              <h3 className="font-semibold text-gray-700 mb-3 text-sm uppercase tracking-wide">Activity Log</h3>
              <div className="space-y-2">
                {logs.map((log: any) => (
                  <div key={log.id} className="flex items-start gap-3 text-sm">
                    <div className="w-2 h-2 rounded-full bg-blue-400 mt-1.5 flex-shrink-0"/>
                    <div>
                      <span className="font-medium text-gray-700">{log.action}</span>
                      {log.detail && <span className="text-gray-500"> — {log.detail}</span>}
                      <span className="text-xs text-gray-400 ml-2">{formatDateTime(log.createdAt)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ✅ W2: Process Return Modal */}
      {showReturn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowReturn(false)}/>
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 space-y-4">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <RotateCcw className="w-5 h-5 text-blue-600"/>Process Vehicle Return
            </h2>

            <div className="grid grid-cols-2 gap-4">
              <div><label className="form-label">Actual Return Date</label>
                <input type="date" value={returnForm.returnDate} onChange={e => setReturnForm(f=>({...f,returnDate:e.target.value}))} className="form-input"/></div>
              <div><label className="form-label">Fuel Level at Return</label>
                <select value={returnForm.fuelLevelIn} onChange={e => setReturnForm(f=>({...f,fuelLevelIn:e.target.value}))} className="form-input">
                  {FUEL_LEVELS.map(l=><option key={l}>{l}</option>)}
                </select></div>
              <div><label className="form-label">Vehicle Condition</label>
                <select value={returnForm.vehicleCondition} onChange={e => setReturnForm(f=>({...f,vehicleCondition:e.target.value}))} className="form-input">
                  {CONDITIONS.map(c=><option key={c}>{c}</option>)}
                </select></div>
              <div><label className="form-label">Damage Charge (PKR)</label>
                <input type="number" value={returnForm.damageCharge} onChange={e => setReturnForm(f=>({...f,damageCharge:e.target.value}))} placeholder="0" className="form-input"/></div>
              <div><label className="form-label">Odometer In (km)</label>
                <input type="number" value={returnForm.odometerIn} onChange={e => setReturnForm(f=>({...f,odometerIn:e.target.value}))} placeholder="optional" className="form-input"/></div>
              <div><label className="form-label">Notes</label>
                <input value={returnForm.notes} onChange={e => setReturnForm(f=>({...f,notes:e.target.value}))} className="form-input"/></div>
            </div>

            {/* Fee summary */}
            {(lateDaysPreview > 0 || returnForm.damageCharge) && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm space-y-1">
                {lateDaysPreview > 0 && <div className="flex justify-between"><span>Late fee ({lateDaysPreview} days × {formatPKR(booking.vehicle?.dailyRate)})</span><span className="font-bold text-amber-700">{formatPKR(lateFeePreview)}</span></div>}
                {returnForm.damageCharge && <div className="flex justify-between"><span>Damage charge</span><span className="font-bold text-red-600">{formatPKR(returnForm.damageCharge)}</span></div>}
                <div className="border-t pt-1 flex justify-between font-bold"><span>Outstanding balance</span><span className="text-red-600">{formatPKR(outstanding + lateFeePreview + Number(returnForm.damageCharge||0))}</span></div>
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <button onClick={() => setShowReturn(false)} className="btn btn-secondary flex-1">Cancel</button>
              <button onClick={handleReturn} disabled={processingReturn} className="btn btn-primary flex-1">
                {processingReturn ? <><Loader2 className="w-4 h-4 animate-spin"/>Processing...</> : '✓ Confirm Return'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      {showPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowPayment(false)}/>
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4">
            <h2 className="text-xl font-bold text-gray-900">Record Payment</h2>
            <div className="bg-blue-50 rounded-lg p-3 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">Total Due</span><span className="font-bold">{formatPKR(booking.totalAmount)}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Paid So Far</span><span className="font-bold text-green-600">{formatPKR(amountPaid)}</span></div>
              <div className="flex justify-between border-t pt-1 mt-1"><span className="font-medium">Remaining</span><span className="font-bold text-red-600">{formatPKR(Math.max(0, totalBase - amountPaid))}</span></div>
            </div>
            <div><label className="form-label">Amount (PKR)</label>
              <input type="number" value={payAmount} onChange={e => setPayAmount(e.target.value)}
                placeholder={String(Math.max(0, totalBase - amountPaid))} className="form-input"/></div>
            <div><label className="form-label">Method</label>
              <select value={payMethod} onChange={e => setPayMethod(e.target.value)} className="form-input">
                {['Cash','Bank Transfer','Card','Cheque'].map(m=><option key={m}>{m}</option>)}
              </select></div>
            <div className="flex gap-3">
              <button onClick={() => setShowPayment(false)} className="btn btn-secondary flex-1">Cancel</button>
              <button onClick={handlePayment} disabled={processingPay} className="btn btn-primary flex-1">
                {processingPay ? 'Saving...' : 'Record Payment'}
              </button>
            </div>
          </div>
        </div>
      )}
      <ActionDialog open={pendingStatus!==null} title="Update booking status" description={`Mark this booking as ${pendingStatus || ''}?`} confirmLabel="Update status" onCancel={()=>setPendingStatus(null)} onSubmit={async()=>{const status=pendingStatus;setPendingStatus(null);if(status)await handleStatusChange(status)}} />
    </div>
  )
}
