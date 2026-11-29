'use client'

import { useState, useEffect, useCallback } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { useToast } from '@/hooks/useToast'
import { Plus, MapPin, Phone } from 'lucide-react'

export default function BranchesPage() {
  const toast = useToast()
  const [branches, setBranches] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ name: '', city: '', address: '', phone: '' })

  const fetchBranches = useCallback(async () => {
    setIsLoading(true)
    const res = await fetch('/api/branches')
    const json = await res.json()
    setBranches(json.data ?? [])
    setIsLoading(false)
  }, [])

  useEffect(() => { fetchBranches() }, [fetchBranches])

  const handleSubmit = async () => {
    const res = await fetch('/api/branches', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    if (res.ok) { toast.success('Branch added'); setShowModal(false); setForm({ name: '', city: '', address: '', phone: '' }); fetchBranches() }
    else toast.error('Failed to add branch')
  }

  return (
    <div className="page-wrapper">
      <PageHeader title="Branches" subtitle="Manage office locations"
        breadcrumbs={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'Branches' }]}
        actions={<button onClick={() => setShowModal(true)} className="btn btn-primary"><Plus size={16} />Add Branch</button>}
      />

      {isLoading ? <div className="text-gray-400 text-sm">Loading...</div> : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {branches.map((b: any) => (
            <div key={b.id} className="card">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center">
                  <MapPin size={24} className="text-blue-600" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900">{b.name}</h3>
                  <p className="text-sm text-gray-500">{b.city}</p>
                </div>
              </div>
              <div className="space-y-2 text-sm text-gray-600">
                <div className="flex items-start gap-2"><MapPin size={16} className="text-gray-400 mt-0.5 shrink-0" /> <span className="line-clamp-2">{b.address || '—'}</span></div>
                <div className="flex items-center gap-2"><Phone size={16} className="text-gray-400 shrink-0" /> <span>{b.phone || '—'}</span></div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowModal(false)} />
          <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-md mx-4 p-6 animate-fade-in">
            <h3 className="font-bold text-gray-900 text-lg mb-4">Add Branch</h3>
            <div className="space-y-4">
              <div><label className="form-label">Branch Name *</label><input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="form-input" placeholder="e.g. Main Branch" /></div>
              <div><label className="form-label">City *</label><input value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} className="form-input" placeholder="e.g. Lahore" /></div>
              <div><label className="form-label">Address</label><textarea value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} className="form-input" rows={2} /></div>
              <div><label className="form-label">Phone</label><input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} className="form-input" placeholder="042-12345678" /></div>
            </div>
            <div className="flex gap-3 mt-5 justify-end">
              <button onClick={() => setShowModal(false)} className="btn btn-secondary">Cancel</button>
              <button onClick={handleSubmit} disabled={!form.name || !form.city} className="btn btn-primary">Save Branch</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
