'use client'
import { useState, useEffect, useCallback } from 'react'
import { Plus, Users, Search, UserPlus, Eye } from 'lucide-react'
import Link from 'next/link'
import { useToast } from '@/hooks/useToast'
import { formatDate } from '@/lib/utils'

export default function EmployeesPage() {
  const toast = useToast()
  const [employees,    setEmployees]    = useState<any[]>([])
  const [roles,        setRoles]        = useState<any[]>([])
  const [branches,     setBranches]     = useState<any[]>([])
  const [loading,      setLoading]      = useState(true)
  const [search,       setSearch]       = useState('')
  const [showModal,    setShowModal]    = useState(false)
  const [saving, setIsSubmitting] = useState(false)
  const [showPass, setShowPass] = useState(false)
  const [form, setForm] = useState({
    name: '', phone: '', email: '', cnic: '',
    roleId: '', branchId: '', joiningDate: new Date().toISOString().split('T')[0],
    username: '', password: '',
  })

  const fetchData = useCallback(async () => {
    setLoading(true)
    const [eRes, rRes, bRes] = await Promise.all([
      fetch(`/api/employees?search=${search}`),
      fetch('/api/roles'),
      fetch('/api/branches'),
    ])
    const eJson = await eRes.json()
    const rJson = await rRes.json()
    const bJson = await bRes.json()
    setEmployees(eJson.data ?? [])
    setRoles(rJson.data ?? [])
    setBranches(bJson.data ?? [])
    setLoading(false)
  }, [search])

  useEffect(() => {
    const t = setTimeout(fetchData, 300)
    return () => clearTimeout(t)
  }, [fetchData])

  const handleSubmit = async () => {
    if (!form.name || !form.phone || !form.roleId) {
      toast.error('Name, phone and role are required')
      return
    }
    setIsSubmitting(true)
    const res = await fetch('/api/employees', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        roleId:   Number(form.roleId),
        branchId: Number(form.branchId) || 1,
        username: form.username || undefined,
        password: form.password || undefined,
      }),
    })
    setIsSubmitting(false)
    if (res.ok) {
      const d = await res.json()
      toast.success(`Employee added — login: ${d.data?.loginUsername || form.username || 'auto-generated'}`)
      setShowModal(false)
      setForm({ name:'', phone:'', email:'', cnic:'', roleId:'', branchId:'', joiningDate: new Date().toISOString().split('T')[0], username:'', password:'' })
      fetchData()
    } else {
      const err = await res.json()
      toast.error(err.error || 'Failed to add employee')
    }
  }

  const roleColors: Record<string,string> = {
    Manager: 'bg-purple-100 text-purple-700', Operator: 'bg-blue-100 text-blue-700',
    'Head of Department': 'bg-indigo-100 text-indigo-700', 'General User': 'bg-gray-100 text-gray-600',
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Employees</h1>
          <p className="text-sm text-gray-500">{employees.length} staff members</p>
        </div>
        <button onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium">
          <Plus className="w-4 h-4" /> Add Employee
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"/>
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search name, phone, CNIC..."
            className="pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-blue-500"/>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {loading
          ? Array(6).fill(0).map((_, i) => <div key={i} className="h-40 bg-gray-200 rounded-xl animate-pulse"/>)
          : employees.length === 0
          ? (
            <div className="col-span-3 text-center py-20">
              <UserPlus className="w-12 h-12 text-gray-300 mx-auto mb-3"/>
              <p className="text-gray-500 font-medium">No employees found</p>
            </div>
          )
          : employees.map(emp => (
            <div key={emp.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 text-sm font-bold flex-shrink-0">
                  {emp.fullName?.charAt(0)?.toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-900 truncate">{emp.fullName}</h3>
                  <p className="text-xs text-gray-500 mt-0.5">{emp.phone}</p>
                  {emp.email && <p className="text-xs text-gray-400 truncate">{emp.email}</p>}
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-gray-50 flex items-center justify-between flex-wrap gap-2">
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${roleColors[emp.role?.name] ?? 'bg-gray-100 text-gray-600'}`}>
                  {emp.role?.name}
                </span>
                <span className="text-xs text-gray-400">{emp.branch?.name ?? '—'}</span>
                <span className="text-xs text-gray-400">Since {formatDate(emp.hireDate)}</span>
              </div>
              <div className="mt-2 pt-2 border-t border-gray-50">
                <Link href={`/employees/${emp.id}`}
                  className="flex items-center justify-center gap-1.5 w-full py-1.5 text-xs text-blue-600 hover:bg-blue-50 rounded-lg transition border border-blue-100 font-medium">
                  <Eye className="w-3.5 h-3.5"/> View Profile
                </Link>
              </div>
            </div>
          ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowModal(false)}/>
          <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-lg mx-4 p-6 animate-fade-in max-h-[90vh] overflow-y-auto">
            <h3 className="font-bold text-gray-900 text-lg mb-1">Add Employee</h3>
            <p className="text-xs text-gray-500 mb-4">Set login credentials below or leave blank to auto-generate.</p>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div><label className="form-label">Full Name *</label>
                  <input value={form.name} onChange={e => setForm(f => ({...f, name:e.target.value}))} className="form-input" placeholder="Muhammad Ali"/>
                </div>
                <div><label className="form-label">Phone *</label>
                  <input value={form.phone} onChange={e => setForm(f => ({...f, phone:e.target.value}))} className="form-input" placeholder="0300-0000000"/>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="form-label">Email</label>
                  <input type="email" value={form.email} onChange={e => setForm(f => ({...f, email:e.target.value}))} className="form-input" placeholder="name@example.com"/>
                </div>
                <div><label className="form-label">CNIC</label>
                  <input value={form.cnic} onChange={e => setForm(f => ({...f, cnic:e.target.value}))} className="form-input" placeholder="XXXXX-XXXXXXX-X"/>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="form-label">Role *</label>
                  <select value={form.roleId} onChange={e => setForm(f => ({...f, roleId:e.target.value}))} className="form-input">
                    <option value="">Select role...</option>
                    {roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                  </select>
                </div>
                <div><label className="form-label">Branch</label>
                  <select value={form.branchId} onChange={e => setForm(f => ({...f, branchId:e.target.value}))} className="form-input">
                    <option value="">Select branch...</option>
                    {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
              </div>
              <div><label className="form-label">Joining Date</label>
                <input type="date" value={form.joiningDate} onChange={e => setForm(f => ({...f, joiningDate:e.target.value}))} className="form-input"/>
              </div>

              {/* Login Credentials */}
              <div className="border border-dashed border-blue-200 rounded-xl p-4 bg-blue-50/50 space-y-3">
                <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide">Login Credentials (optional)</p>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className="form-label">Username</label>
                    <input value={form.username}
                      onChange={e => setForm(f => ({...f, username: e.target.value}))}
                      className="form-input" placeholder={form.name ? form.name.toLowerCase().replace(/\s+/g, '.') : 'auto'}/>
                    <p className="text-xs text-gray-400 mt-0.5">Leave blank to auto-generate</p>
                  </div>
                  <div><label className="form-label">Password</label>
                    <div className="relative">
                      <input
                        type={showPass ? 'text' : 'password'}
                        value={form.password}
                        onChange={e => setForm(f => ({...f, password: e.target.value}))}
                        className="form-input pr-16"
                        placeholder="Minimum 8 characters"
                      />
                      <button type="button" onClick={() => setShowPass(s => !s)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-blue-600 hover:underline">
                        {showPass ? 'Hide' : 'Show'}
                      </button>
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">Required; use a unique temporary password</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-5 justify-end">
              <button onClick={() => setShowModal(false)} className="btn btn-secondary">Cancel</button>
              <button onClick={handleSubmit} disabled={saving} className="btn btn-primary">
                {saving ? 'Saving...' : 'Add Employee'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
