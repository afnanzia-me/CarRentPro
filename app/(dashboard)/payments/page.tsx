'use client'
import { useState, useEffect, useCallback } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton'
import { useToast } from '@/hooks/useToast'
import { formatPKR, formatDateTime } from '@/lib/utils'
import { CreditCard, Plus, DollarSign } from 'lucide-react'

const METHODS = ['Cash', 'BankTransfer', 'Cheque', 'EasyPaisa', 'JazzCash', 'Card']

export default function PaymentsPage() {
  const toast = useToast()
  const [payments,     setPayments]     = useState<any[]>([])
  const [total,        setTotal]        = useState(0)
  const [isLoading,    setIsLoading]    = useState(true)
  const [showModal,    setShowModal]    = useState(false)
  const [bookingId,    setBookingId]    = useState('')
  const [amount,       setAmount]       = useState('')
  const [method,       setMethod]       = useState('Cash')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const fetchPayments = useCallback(async () => {
    setIsLoading(true)
    const res  = await fetch('/api/payments?pageSize=50')
    const json = await res.json()
    setPayments(json.data ?? [])
    setTotal(json.total ?? 0)
    setIsLoading(false)
  }, [])

  useEffect(() => { fetchPayments() }, [fetchPayments])

  const totalReceived = payments.reduce((s, p) => s + Number(p.amount), 0)

  const handleSubmit = async () => {
    if (!bookingId || !amount) return
    setIsSubmitting(true)
    const res = await fetch('/api/payments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bookingId: Number(bookingId), amount: Number(amount), method }),
    })
    setIsSubmitting(false)
    if (res.ok) {
      toast.success('Payment recorded')
      setShowModal(false); setBookingId(''); setAmount(''); setMethod('Cash')
      fetchPayments()
    } else {
      const err = await res.json()
      toast.error(err.error || 'Failed to record payment')
    }
  }

  const METHOD_COLORS: Record<string, string> = {
    Cash: 'bg-green-100 text-green-700', BankTransfer: 'bg-blue-100 text-blue-700',
    Cheque: 'bg-gray-100 text-gray-700', EasyPaisa: 'bg-orange-100 text-orange-700',
    JazzCash: 'bg-red-100 text-red-700', Card: 'bg-violet-100 text-violet-700',
  }
  const STATUS_COLORS: Record<string, string> = {
    Paid: 'bg-green-100 text-green-700', Unpaid: 'bg-red-100 text-red-700', Partial: 'bg-amber-100 text-amber-700',
  }

  return (
    <div className="page-wrapper">
      <PageHeader
        title="Payments"
        subtitle={`${total} payment records`}
        breadcrumbs={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'Payments' }]}
        actions={
          <button onClick={() => setShowModal(true)} className="btn btn-primary">
            <Plus size={16} /> Record Payment
          </button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="kpi-card">
          <div className="kpi-icon bg-green-100"><DollarSign size={22} className="text-green-600" /></div>
          <div><p className="text-xs text-gray-500">Total Received</p><p className="text-xl font-bold text-gray-900">{formatPKR(totalReceived)}</p></div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon bg-blue-100"><CreditCard size={22} className="text-blue-600" /></div>
          <div><p className="text-xs text-gray-500">Total Transactions</p><p className="text-xl font-bold text-gray-900">{total}</p></div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon bg-amber-100"><CreditCard size={22} className="text-amber-600" /></div>
          <div><p className="text-xs text-gray-500">Avg. Transaction</p><p className="text-xl font-bold text-gray-900">{formatPKR(payments.length > 0 ? totalReceived / payments.length : 0)}</p></div>
        </div>
      </div>

      {isLoading ? <LoadingSkeleton rows={10} /> : (
        <div className="card p-0 overflow-hidden">
          <table className="data-table">
            <thead><tr><th>Booking</th><th>Customer</th><th>Amount</th><th>Method</th><th>Status</th><th>Date</th></tr></thead>
            <tbody>
              {payments.length === 0
                ? <tr><td colSpan={6} className="text-center py-12 text-gray-400">No payments recorded</td></tr>
                : payments.map(p => (
                  <tr key={p.id}>
                    <td className="font-mono text-xs text-blue-600">{p.booking?.bookingCode || `#BOK-${String(p.bookingId).padStart(4,'0')}`}</td>
                    <td className="font-medium text-sm">{p.booking?.customer?.fullName ?? '—'}</td>
                    <td className="font-bold text-green-700 text-sm">{formatPKR(Number(p.amount))}</td>
                    <td><span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${METHOD_COLORS[p.method] ?? 'bg-gray-100 text-gray-600'}`}>{p.method}</span></td>
                    <td><span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${STATUS_COLORS[p.status] ?? 'bg-gray-100 text-gray-600'}`}>{p.status}</span></td>
                    <td className="text-xs text-gray-500">{formatDateTime(p.receivedAt)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowModal(false)} />
          <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-md mx-4 p-6 animate-fade-in">
            <h3 className="font-bold text-gray-900 text-lg mb-4">Record Payment</h3>
            <div className="space-y-4">
              <div>
                <label className="form-label">Booking ID *</label>
                <input type="number" value={bookingId} onChange={e => setBookingId(e.target.value)}
                  className="form-input" placeholder="e.g. 42" />
              </div>
              <div>
                <label className="form-label">Amount (PKR) *</label>
                <input type="number" value={amount} onChange={e => setAmount(e.target.value)}
                  className="form-input" placeholder="0" min="1" />
              </div>
              <div>
                <label className="form-label">Payment Method</label>
                <select value={method} onChange={e => setMethod(e.target.value)} className="form-input">
                  {METHODS.map(m => <option key={m}>{m}</option>)}
                </select>
              </div>
            </div>
            <div className="flex gap-3 mt-5 justify-end">
              <button onClick={() => setShowModal(false)} className="btn btn-secondary">Cancel</button>
              <button onClick={handleSubmit} disabled={isSubmitting || !bookingId || !amount} className="btn btn-primary">
                {isSubmitting ? 'Saving...' : 'Save Payment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
