'use client'
import { useState, useEffect, useCallback } from 'react'
import { Plus, Grid3X3, List, Search, Car, MapPin, Edit, Trash2, Eye } from 'lucide-react'
import { formatPKR } from '@/lib/utils'
import Link from 'next/link'
import { toast } from 'sonner'
import { VehicleForm } from '@/components/vehicles/VehicleForm'
import { VehicleImage } from '@/components/shared/VehicleImage'
import { ActionDialog } from '@/components/shared/ActionDialog'

const STATUSES   = ['All', 'Available', 'Rented', 'OutOfOrder', 'UnderMaintenance']
const CATEGORIES = ['All', 'Sedan', 'SUV', 'Hatchback', 'Van', 'Luxury']

const statusBadge: Record<string, string> = {
  Available:        'bg-green-100 text-green-700',
  Rented:           'bg-blue-100 text-blue-700',
  OutOfOrder:       'bg-red-100 text-red-700',
  UnderMaintenance: 'bg-amber-100 text-amber-700',
}

export default function VehiclesPage() {
  const [vehicles, setVehicles] = useState<any[]>([])
  const [view, setView]         = useState<'grid' | 'list'>('grid')
  const [status, setStatus]     = useState('All')
  const [category, setCategory] = useState('All')
  const [search, setSearch]     = useState('')
  const [loading, setLoading]   = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing]   = useState<any>(null)
  const [deleteId, setDeleteId] = useState<number|null>(null)

  const fetchVehicles = useCallback(() => {
    setLoading(true)
    const q = new URLSearchParams({ status, category, search })
    fetch(`/api/vehicles?${q}`)
      .then(r => r.json())
      .then(d => { setVehicles(d.data ?? []); setLoading(false) })
      .catch(() => setLoading(false))
  }, [status, category, search])

  useEffect(() => {
    const t = setTimeout(fetchVehicles, 300)
    return () => clearTimeout(t)
  }, [fetchVehicles])

  async function handleDelete(id: number) {
    const r = await fetch(`/api/vehicles/${id}`, { method: 'DELETE' })
    if (r.ok) { toast.success('Vehicle deleted'); fetchVehicles() }
    else toast.error('Cannot delete — vehicle has bookings')
  }

  async function handleSave(data: any) {
    const url    = editing ? `/api/vehicles/${editing.id}` : '/api/vehicles'
    const method = editing ? 'PUT' : 'POST'
    const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
    if (r.ok) {
      toast.success(editing ? 'Vehicle updated' : 'Vehicle added')
      setShowForm(false); setEditing(null); fetchVehicles()
    } else toast.error('Failed to save vehicle')
  }

  const labelStatus = (s: string) =>
    s === 'OutOfOrder' ? 'Out of Order' : s === 'UnderMaintenance' ? 'Maintenance' : s

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Vehicle Fleet</h1>
          <p className="text-sm text-gray-500">{vehicles.length} vehicles total</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setView('grid')} className={`p-2 rounded-lg border ${view === 'grid' ? 'bg-blue-50 border-blue-200 text-blue-600' : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}>
            <Grid3X3 className="w-4 h-4" />
          </button>
          <button onClick={() => setView('list')} className={`p-2 rounded-lg border ${view === 'list' ? 'bg-blue-50 border-blue-200 text-blue-600' : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}>
            <List className="w-4 h-4" />
          </button>
          <button onClick={() => { setEditing(null); setShowForm(true) }}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition">
            <Plus className="w-4 h-4" /> Add Vehicle
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search registration, make, model..."
            className="pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <div className="flex gap-1 flex-wrap">
          {STATUSES.map(s => (
            <button key={s} onClick={() => setStatus(s)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition ${status === s ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
              {labelStatus(s)}
            </button>
          ))}
        </div>
        <select value={category} onChange={e => setCategory(e.target.value)}
          className="text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
          {CATEGORIES.map(c => <option key={c}>{c}</option>)}
        </select>
      </div>

      {/* Grid View */}
      {view === 'grid' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {loading
            ? Array(6).fill(0).map((_, i) => <div key={i} className="h-64 bg-gray-200 rounded-xl animate-pulse" />)
            : vehicles.length === 0
            ? (
              <div className="col-span-3 text-center py-20">
                <Car className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500 font-medium">No vehicles found</p>
                <p className="text-gray-400 text-sm">Try adjusting your filters</p>
              </div>
            )
            : vehicles.map(v => (
              <div key={v.id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow">
                <div className="relative bg-gradient-to-br from-slate-100 to-slate-200 h-40 flex items-center justify-center">
                  <VehicleImage vehicle={v} className="h-40" />
                  <span className={`absolute top-3 right-3 text-xs px-2.5 py-1 rounded-full font-semibold ${statusBadge[v.status]}`}>
                    {labelStatus(v.status)}
                  </span>
                </div>
                <div className="p-4">
                  <h3 className="font-bold text-gray-900">{v.make} {v.model} {v.year}</h3>
                  <p className="text-xs text-gray-400 font-mono mt-0.5">{v.registrationNumber}</p>
                  <div className="flex items-center gap-2 mt-2 flex-wrap">
                    <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{v.category}</span>
                    <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{v.color}</span>
                  </div>
                  <div className="flex items-center justify-between mt-3">
                    <p className="font-bold text-blue-600">{formatPKR(v.dailyRate)}<span className="text-xs text-gray-400 font-normal">/day</span></p>
                    <div className="flex items-center gap-1 text-gray-400 text-xs">
                      <MapPin className="w-3 h-3" />{v.branch?.city}
                    </div>
                  </div>
                  <div className="flex gap-2 mt-3 pt-3 border-t border-gray-100">
                    <Link href={`/vehicles/${v.id}`}
                      className="flex-1 flex items-center justify-center gap-1 py-1.5 text-xs border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-600">
                      <Eye className="w-3 h-3" />View
                    </Link>
                    <button onClick={() => { setEditing(v); setShowForm(true) }}
                      className="flex-1 flex items-center justify-center gap-1 py-1.5 text-xs border border-blue-200 rounded-lg hover:bg-blue-50 text-blue-600">
                      <Edit className="w-3 h-3" />Edit
                    </button>
                    <button onClick={() => setDeleteId(v.id)}
                      className="flex items-center justify-center p-1.5 text-xs border border-red-200 rounded-lg hover:bg-red-50 text-red-500">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
        </div>
      )}

      {/* List View */}
      {view === 'list' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
              <tr>
                {['Registration', 'Vehicle', 'Category', 'Year', 'Daily Rate', 'Branch', 'Status', 'Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading
                ? Array(5).fill(0).map((_, i) => <tr key={i}><td colSpan={8} className="px-4 py-3"><div className="h-4 bg-gray-100 rounded animate-pulse" /></td></tr>)
                : vehicles.map(v => (
                  <tr key={v.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-xs font-medium text-gray-700">{v.registrationNumber}</td>
                    <td className="px-4 py-3 font-medium text-gray-900">{v.make} {v.model}</td>
                    <td className="px-4 py-3 text-gray-600">{v.category}</td>
                    <td className="px-4 py-3 text-gray-600">{v.year}</td>
                    <td className="px-4 py-3 font-medium text-blue-600">{formatPKR(v.dailyRate)}</td>
                    <td className="px-4 py-3 text-gray-600">{v.branch?.name}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-1 rounded-full font-medium ${statusBadge[v.status]}`}>{labelStatus(v.status)}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <Link href={`/vehicles/${v.id}`} className="text-blue-600 hover:underline text-xs">View</Link>
                        <button onClick={() => { setEditing(v); setShowForm(true) }} className="text-gray-600 hover:text-blue-600 text-xs">Edit</button>
                        <button onClick={() => setDeleteId(v.id)} className="text-red-500 hover:underline text-xs">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <VehicleForm vehicle={editing} onSave={handleSave} onClose={() => { setShowForm(false); setEditing(null) }} />
      )}
      <ActionDialog open={deleteId!==null} title="Delete vehicle" description="Vehicles with rental history cannot be deleted." confirmLabel="Delete" tone="danger" onCancel={()=>setDeleteId(null)} onSubmit={async()=>{const id=deleteId;setDeleteId(null);if(id!==null)await handleDelete(id)}} />
    </div>
  )
}
