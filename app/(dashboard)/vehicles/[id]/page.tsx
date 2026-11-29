'use client'
import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { ArrowLeft, Car, Building2, Calendar, Wrench, Edit } from 'lucide-react'
import Link from 'next/link'
import { formatPKR, formatDate } from '@/lib/utils'
import { useToast } from '@/hooks/useToast'

const STATUS_BADGE: Record<string, string> = {
  Available: 'bg-green-100 text-green-700', Rented: 'bg-blue-100 text-blue-700',
  OutOfOrder: 'bg-red-100 text-red-700',    UnderMaintenance: 'bg-amber-100 text-amber-700',
}

export default function VehicleDetailPage() {
  const { id }   = useParams<{ id: string }>()
  const toast    = useToast()
  const [vehicle, setVehicle] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [tab,     setTab]     = useState<'bookings' | 'maintenance'>('bookings')

  useEffect(() => {
    fetch(`/api/vehicles/${id}`)
      .then(r => r.json())
      .then(d => { setVehicle(d.data ?? d); setLoading(false) })
      .catch(() => setLoading(false))
  }, [id])

  async function handleStatusChange(status: string) {
    const r = await fetch(`/api/vehicles/${id}`, {
      method:  'PUT',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ ...vehicle, status, branchId: vehicle.branchId, dailyRate: vehicle.dailyRate }),
    })
    if (r.ok) {
      const d = await r.json()
      setVehicle((prev: any) => ({ ...prev, status: (d.data ?? d).status }))
      toast.success('Status updated')
    } else toast.error('Failed to update status')
  }

  if (loading) return (
    <div className="space-y-5 animate-pulse">
      <div className="h-8 w-56 bg-gray-200 rounded"/>
      <div className="grid grid-cols-2 gap-4">{Array(4).fill(0).map((_,i) => <div key={i} className="h-32 bg-gray-200 rounded-xl"/>)}</div>
      <div className="h-64 bg-gray-200 rounded-xl"/>
    </div>
  )

  if (!vehicle) return (
    <div className="text-center py-20">
      <p className="text-gray-500">Vehicle not found.</p>
      <Link href="/vehicles" className="text-blue-600 hover:underline text-sm mt-2 block">Back to fleet</Link>
    </div>
  )

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/vehicles" className="p-2 hover:bg-gray-100 rounded-lg transition">
            <ArrowLeft className="w-5 h-5 text-gray-600"/>
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-gray-900">{vehicle.year} {vehicle.make} {vehicle.model}</h1>
              <span className={`text-sm px-3 py-1 rounded-full font-semibold ${STATUS_BADGE[vehicle.status]}`}>{vehicle.status}</span>
            </div>
            <p className="text-sm font-mono text-gray-400 mt-0.5">{vehicle.registrationNumber}</p>
          </div>
        </div>
        <Link href="/vehicles" className="flex items-center gap-2 px-4 py-2 border border-gray-200 hover:bg-gray-50 text-gray-700 rounded-lg text-sm">
          <Edit className="w-4 h-4"/> Edit in Fleet
        </Link>
      </div>

      {/* Quick info cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
          <div className="flex items-center gap-2 text-xs text-gray-500 mb-1"><Car className="w-3.5 h-3.5"/> Daily Rate</div>
          <p className="text-xl font-bold text-blue-600">{formatPKR(vehicle.dailyRate)}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
          <div className="flex items-center gap-2 text-xs text-gray-500 mb-1"><Calendar className="w-3.5 h-3.5"/> Total Bookings</div>
          <p className="text-xl font-bold text-gray-800">{vehicle._count?.bookings ?? 0}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
          <div className="flex items-center gap-2 text-xs text-gray-500 mb-1"><Wrench className="w-3.5 h-3.5"/> Maintenance Records</div>
          <p className="text-xl font-bold text-gray-800">{vehicle._count?.maintenanceRecords ?? 0}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
          <div className="flex items-center gap-2 text-xs text-gray-500 mb-1"><Building2 className="w-3.5 h-3.5"/> Branch</div>
          <p className="text-sm font-semibold text-gray-700">{vehicle.branch?.name ?? '—'}</p>
          <p className="text-xs text-gray-400">{vehicle.branch?.city}</p>
        </div>
      </div>

      {/* Vehicle image + specs */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        {vehicle.imageUrl && (
          <div className="h-52 bg-gray-100 overflow-hidden">
            <img
              src={vehicle.imageUrl}
              alt={`${vehicle.make} ${vehicle.model}`}
              className="w-full h-full object-cover"
              onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
            />
          </div>
        )}
        <div className="p-5">
          <h2 className="font-semibold text-gray-700 mb-4 text-sm uppercase tracking-wide">Vehicle Specifications</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            {[
              { label: 'Make',       value: vehicle.make     },
              { label: 'Model',      value: vehicle.model    },
              { label: 'Year',       value: vehicle.year     },
              { label: 'Color',      value: vehicle.color    },
              { label: 'Category',   value: vehicle.category },
              { label: 'Daily Rate', value: formatPKR(vehicle.dailyRate) },
            ].map(({ label, value }) => (
              <div key={label} className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500 mb-0.5">{label}</p>
                <p className="font-semibold text-gray-900">{value}</p>
              </div>
            ))}
          </div>
          {vehicle.notes && (
            <div className="mt-4 p-3 bg-amber-50 rounded-lg text-sm">
              <p className="text-xs text-amber-600 mb-1 font-medium">Notes</p>
              <p className="text-amber-800">{vehicle.notes}</p>
            </div>
          )}
        </div>
      </div>


      {/* Change Status */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <h2 className="font-semibold text-gray-700 mb-3 text-sm uppercase tracking-wide">Change Status</h2>
        <div className="flex flex-wrap gap-2">
          {['Available','Rented','UnderMaintenance','OutOfOrder'].map(s => (
            <button key={s} onClick={() => handleStatusChange(s)} disabled={vehicle.status === s}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition border ${vehicle.status === s
                ? `${STATUS_BADGE[s]} border-transparent cursor-default`
                : 'border-gray-200 hover:bg-gray-50 text-gray-600'}`}>
              {s === 'UnderMaintenance' ? 'Under Maintenance' : s === 'OutOfOrder' ? 'Out of Order' : s}
            </button>
          ))}
        </div>
      </div>

      {/* Tabs: Bookings / Maintenance */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="flex border-b border-gray-100">
          {(['bookings', 'maintenance'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-5 py-3 text-sm font-medium transition capitalize ${tab === t ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/50' : 'text-gray-500 hover:text-gray-800'}`}>
              {t} ({t === 'bookings' ? vehicle._count?.bookings ?? 0 : vehicle._count?.maintenanceRecords ?? 0})
            </button>
          ))}
        </div>

        <div className="overflow-x-auto">
          {tab === 'bookings' ? (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">Booking</th>
                  <th className="px-4 py-3 text-left">Customer</th>
                  <th className="px-4 py-3 text-left">Period</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {!vehicle.bookings?.length
                  ? <tr><td colSpan={5} className="text-center py-10 text-gray-400">No bookings yet</td></tr>
                  : vehicle.bookings.map((b: any) => (
                    <tr key={b.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <Link href={`/bookings/${b.id}`} className="font-mono text-xs text-blue-600 hover:underline font-semibold">{b.bookingCode}</Link>
                      </td>
                      <td className="px-4 py-3 text-gray-700">{b.customer?.fullName}</td>
                      <td className="px-4 py-3 text-gray-500 text-xs">{formatDate(b.startDate)} → {formatDate(b.endDate)}</td>
                      <td className="px-4 py-3 text-right font-semibold">{formatPKR(Number(b.totalAmount))}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          b.status === 'Completed' ? 'bg-gray-100 text-gray-600' :
                          b.status === 'Confirmed' ? 'bg-green-100 text-green-700' :
                          b.status === 'Cancelled' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>{b.status}</span>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">Type</th>
                  <th className="px-4 py-3 text-left">Description</th>
                  <th className="px-4 py-3 text-left">Date</th>
                  <th className="px-4 py-3 text-right">Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {!vehicle.maintenanceRecords?.length
                  ? <tr><td colSpan={4} className="text-center py-10 text-gray-400">No maintenance records</td></tr>
                  : vehicle.maintenanceRecords.map((m: any) => (
                    <tr key={m.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3"><span className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full font-medium">{m.maintenanceType}</span></td>
                      <td className="px-4 py-3 text-gray-600 max-w-xs truncate">{m.notes || '—'}</td>
                      <td className="px-4 py-3 text-gray-500 text-xs">{formatDate(m.scheduledDate)}</td>
                      <td className="px-4 py-3 text-right font-semibold text-red-600">{formatPKR(Number(m.cost))}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}
