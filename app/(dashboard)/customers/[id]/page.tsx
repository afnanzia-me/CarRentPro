'use client'
import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { ArrowLeft, User, Phone, CreditCard, Calendar, FileText, TrendingUp } from 'lucide-react'
import Link from 'next/link'
import { formatPKR, formatDate, isExpiringSoon, isExpired } from '@/lib/utils'
import { useToast } from '@/hooks/useToast'

const STATUS_COLORS: Record<string, string> = {
  Confirmed: 'bg-green-100 text-green-700', Unconfirmed: 'bg-amber-100 text-amber-700',
  Cancelled: 'bg-red-100 text-red-700',    Completed:   'bg-gray-100 text-gray-600',
  Paid:      'bg-green-100 text-green-700', Unpaid:      'bg-red-100 text-red-700',
  Partial:   'bg-amber-100 text-amber-700',
}

export default function CustomerDetailPage() {
  const { id }    = useParams<{ id: string }>()
  const toast     = useToast()
  const [customer, setCustomer] = useState<any>(null)
  const [loading,  setLoading]  = useState(true)
  const [editing,  setEditing]  = useState(false)
  const [form,     setForm]     = useState<any>({})
  const [saving,   setSaving]   = useState(false)

  useEffect(() => {
    fetch(`/api/customers/${id}`)
      .then(r => r.json())
      .then(d => {
        const c = d.data ?? d
        setCustomer(c)
        setForm({
          fullName:      c.fullName,
          cnic:          c.cnic,
          phone:         c.phone,
          email:         c.email        ?? '',
          address:       c.address      ?? '',
          licenseNumber: c.licenseNumber ?? '',
          licenseExpiry: c.licenseExpiry ? new Date(c.licenseExpiry).toISOString().split('T')[0] : '',
          notes:         c.notes        ?? '',
        })
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [id])

  const handleSave = async () => {
    setSaving(true)
    const r = await fetch(`/api/customers/${id}`, {
      method:  'PUT',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(form),
    })
    setSaving(false)
    if (r.ok) {
      const d = await r.json()
      setCustomer((prev: any) => ({ ...prev, ...(d.data ?? d) }))
      setEditing(false)
      toast.success('Customer updated')
    } else toast.error('Failed to update customer')
  }

  if (loading) return (
    <div className="space-y-5 animate-pulse">
      <div className="h-8 w-56 bg-gray-200 rounded"/>
      <div className="grid grid-cols-3 gap-4">{Array(3).fill(0).map((_,i) => <div key={i} className="h-36 bg-gray-200 rounded-xl"/>)}</div>
      <div className="h-64 bg-gray-200 rounded-xl"/>
    </div>
  )

  if (!customer) return (
    <div className="text-center py-20">
      <p className="text-gray-500">Customer not found.</p>
      <Link href="/customers" className="text-blue-600 hover:underline text-sm mt-2 block">Back to customers</Link>
    </div>
  )

  const licenseExpired    = customer.licenseExpiry && isExpired(customer.licenseExpiry)
  const licenseExpiringSoon = customer.licenseExpiry && isExpiringSoon(customer.licenseExpiry)

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/customers" className="p-2 hover:bg-gray-100 rounded-lg transition">
            <ArrowLeft className="w-5 h-5 text-gray-600"/>
          </Link>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center text-white text-lg font-bold">
              {customer.fullName?.charAt(0)?.toUpperCase()}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{customer.fullName}</h1>
              <p className="text-sm text-gray-500">{customer.phone}</p>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          {editing ? (
            <>
              <button onClick={() => setEditing(false)} className="px-3 py-2 border border-gray-200 rounded-lg text-sm hover:bg-gray-50">Cancel</button>
              <button onClick={handleSave} disabled={saving} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-60">
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </>
          ) : (
            <button onClick={() => setEditing(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
              Edit Customer
            </button>
          )}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
          <div className="flex items-center gap-2 text-xs text-gray-500 mb-1"><TrendingUp className="w-3.5 h-3.5"/> Total Spent</div>
          <p className="text-xl font-bold text-green-600">{formatPKR(customer.totalSpent)}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
          <div className="flex items-center gap-2 text-xs text-gray-500 mb-1"><Calendar className="w-3.5 h-3.5"/> Total Bookings</div>
          <p className="text-xl font-bold text-blue-600">{customer.totalBookings}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
          <div className="flex items-center gap-2 text-xs text-gray-500 mb-1"><FileText className="w-3.5 h-3.5"/> Member Since</div>
          <p className="text-sm font-semibold text-gray-700">{formatDate(customer.createdAt)}</p>
        </div>
        <div className={`rounded-xl border shadow-sm p-4 ${licenseExpired ? 'bg-red-50 border-red-200' : licenseExpiringSoon ? 'bg-amber-50 border-amber-200' : 'bg-white border-gray-100'}`}>
          <div className="flex items-center gap-2 text-xs text-gray-500 mb-1"><CreditCard className="w-3.5 h-3.5"/> License Expiry</div>
          <p className={`text-sm font-semibold ${licenseExpired ? 'text-red-600' : licenseExpiringSoon ? 'text-amber-600' : 'text-gray-700'}`}>
            {customer.licenseExpiry ? formatDate(customer.licenseExpiry) : '—'}
            {licenseExpired && <span className="ml-1 text-xs">(Expired)</span>}
            {licenseExpiringSoon && !licenseExpired && <span className="ml-1 text-xs">(Expiring Soon)</span>}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Details / Edit form */}
        <div className="lg:col-span-1 bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <h2 className="font-semibold text-gray-700 mb-4 flex items-center gap-2 text-sm uppercase tracking-wide">
            <User className="w-4 h-4 text-blue-600"/> Customer Details
          </h2>
          {editing ? (
            <div className="space-y-3">
              {[
                { label: 'Full Name',       key: 'fullName',      type: 'text'  },
                { label: 'CNIC',            key: 'cnic',          type: 'text'  },
                { label: 'Phone',           key: 'phone',         type: 'tel'   },
                { label: 'Email',           key: 'email',         type: 'email' },
                { label: 'Address',         key: 'address',       type: 'text'  },
                { label: 'License Number',  key: 'licenseNumber', type: 'text'  },
                { label: 'License Expiry',  key: 'licenseExpiry', type: 'date'  },
              ].map(({ label, key, type }) => (
                <div key={key}>
                  <label className="form-label">{label}</label>
                  <input type={type} value={form[key] ?? ''} onChange={e => setForm((f: any) => ({ ...f, [key]: e.target.value }))} className="form-input"/>
                </div>
              ))}
              <div>
                <label className="form-label">Notes</label>
                <textarea value={form.notes ?? ''} onChange={e => setForm((f: any) => ({ ...f, notes: e.target.value }))} className="form-input h-20 resize-none"/>
              </div>
            </div>
          ) : (
            <dl className="space-y-3">
              {[
                { label: 'CNIC',           value: customer.cnic          },
                { label: 'Phone',          value: customer.phone         },
                { label: 'Email',          value: customer.email         },
                { label: 'Address',        value: customer.address       },
                { label: 'License No.',    value: customer.licenseNumber },
              ].map(({ label, value }) => (
                <div key={label} className="flex justify-between items-start gap-4 text-sm">
                  <dt className="text-gray-500 flex-shrink-0">{label}</dt>
                  <dd className="font-medium text-gray-900 text-right">{value || '—'}</dd>
                </div>
              ))}
              {customer.notes && (
                <div className="pt-3 border-t border-gray-100">
                  <p className="text-xs text-gray-500 mb-1">Notes</p>
                  <p className="text-sm text-gray-700">{customer.notes}</p>
                </div>
              )}
            </dl>
          )}
        </div>

        {/* Booking history */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-blue-600"/>
            <h2 className="font-semibold text-gray-700 text-sm uppercase tracking-wide">Booking History</h2>
            <span className="ml-auto text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">{customer.totalBookings}</span>
          </div>
          <div className="overflow-x-auto max-h-[440px] overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-gray-50 text-xs text-gray-500 uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">Booking</th>
                  <th className="px-4 py-3 text-left">Vehicle</th>
                  <th className="px-4 py-3 text-left">Period</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {customer.bookings?.length === 0 ? (
                  <tr><td colSpan={5} className="text-center py-12 text-gray-400">No booking history</td></tr>
                ) : customer.bookings?.map((b: any) => (
                  <tr key={b.id} className="hover:bg-gray-50 transition">
                    <td className="px-4 py-3">
                      <Link href={`/bookings/${b.id}`} className="font-mono text-xs text-blue-600 hover:underline font-semibold">{b.bookingCode}</Link>
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      <p>{b.vehicle?.make} {b.vehicle?.model}</p>
                      <p className="text-xs text-gray-400 font-mono">{b.vehicle?.registrationNumber}</p>
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">
                      {formatDate(b.startDate)} → {formatDate(b.endDate)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-gray-900">{formatPKR(Number(b.totalAmount))}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[b.status] ?? 'bg-gray-100 text-gray-600'}`}>{b.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
