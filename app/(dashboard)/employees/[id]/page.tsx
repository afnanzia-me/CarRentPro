'use client'
import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, User, Phone, Mail, Calendar, Shield, Building2, Trash2, Edit2, Save, X } from 'lucide-react'
import Link from 'next/link'
import { formatDate } from '@/lib/utils'
import { useToast } from '@/hooks/useToast'
import { ActionDialog } from '@/components/shared/ActionDialog'

export default function EmployeeDetailPage() {
  const { id }    = useParams<{ id: string }>()
  const router    = useRouter()
  const toast     = useToast()
  const [emp,     setEmp]     = useState<any>(null)
  const [roles,   setRoles]   = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [saving,  setSaving]  = useState(false)
  const [form,    setForm]    = useState<any>({})
  const [confirmDeactivate, setConfirmDeactivate] = useState(false)

  useEffect(() => {
    Promise.all([
      fetch(`/api/employees/${id}`).then(r => r.json()),
      fetch('/api/roles').then(r => r.json()),
    ]).then(([eJson, rJson]) => {
      const e = eJson.data ?? eJson
      setEmp(e)
      setForm({
        fullName: e.fullName, phone: e.phone, email: e.email ?? '',
        cnic: e.cnic ?? '', roleId: e.roleId, isActive: e.isActive,
      })
      setRoles(rJson.data ?? [])
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [id])

  const handleSave = async () => {
    setSaving(true)
    const r = await fetch(`/api/employees/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    setSaving(false)
    if (r.ok) {
      const d = await r.json()
      setEmp((prev: any) => ({ ...prev, ...(d.data ?? d) }))
      setEditing(false)
      toast.success('Employee updated')
    } else toast.error('Failed to update employee')
  }

  const handleDeactivate = async () => {
    const r = await fetch(`/api/employees/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, isActive: false }),
    })
    if (r.ok) { toast.success('Employee deactivated'); router.push('/employees') }
    else toast.error('Failed to deactivate')
  }

  if (loading) return (
    <div className="space-y-5 animate-pulse">
      <div className="h-8 w-56 bg-gray-200 rounded"/>
      <div className="grid grid-cols-3 gap-4">{Array(3).fill(0).map((_,i)=><div key={i} className="h-36 bg-gray-200 rounded-xl"/>)}</div>
    </div>
  )

  if (!emp) return (
    <div className="text-center py-20">
      <p className="text-gray-500">Employee not found.</p>
      <Link href="/employees" className="text-blue-600 hover:underline text-sm mt-2 block">Back to employees</Link>
    </div>
  )

  const roleColors: Record<string,string> = {
    Manager: 'bg-purple-100 text-purple-700', Operator: 'bg-blue-100 text-blue-700',
    'Head of Department': 'bg-indigo-100 text-indigo-700', 'General User': 'bg-gray-100 text-gray-600',
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/employees" className="p-2 hover:bg-gray-100 rounded-lg transition">
            <ArrowLeft className="w-5 h-5 text-gray-600"/>
          </Link>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center text-white text-lg font-bold">
              {emp.fullName?.charAt(0)?.toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold text-gray-900">{emp.fullName}</h1>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${emp.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                  {emp.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              <p className="text-sm text-gray-500">{emp.role?.name} · {emp.branch?.name}</p>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          {editing ? (
            <>
              <button onClick={() => setEditing(false)} className="flex items-center gap-1.5 px-3 py-2 border border-gray-200 rounded-lg text-sm hover:bg-gray-50"><X className="w-4 h-4"/>Cancel</button>
              <button onClick={handleSave} disabled={saving} className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"><Save className="w-4 h-4"/>{saving ? 'Saving...' : 'Save'}</button>
            </>
          ) : (
            <>
              <button onClick={()=>setConfirmDeactivate(true)} disabled={!emp.isActive}
                className="flex items-center gap-1.5 px-3 py-2 border border-red-200 text-red-600 rounded-lg text-sm hover:bg-red-50 disabled:opacity-40">
                <Trash2 className="w-4 h-4"/>Deactivate
              </button>
              <button onClick={() => setEditing(true)}
                className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
                <Edit2 className="w-4 h-4"/>Edit
              </button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Profile / Edit form */}
        <div className="md:col-span-1 bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <h2 className="font-semibold text-gray-700 mb-4 text-sm uppercase tracking-wide flex items-center gap-2">
            <User className="w-4 h-4 text-blue-600"/>Employee Details
          </h2>

          {editing ? (
            <div className="space-y-3">
              <div><label className="form-label">Full Name</label>
                <input value={form.fullName} onChange={e => setForm((f:any)=>({...f,fullName:e.target.value}))} className="form-input"/>
              </div>
              <div><label className="form-label">Phone</label>
                <input value={form.phone} onChange={e => setForm((f:any)=>({...f,phone:e.target.value}))} className="form-input"/>
              </div>
              <div><label className="form-label">Email</label>
                <input type="email" value={form.email} onChange={e => setForm((f:any)=>({...f,email:e.target.value}))} className="form-input"/>
              </div>
              <div><label className="form-label">CNIC</label>
                <input value={form.cnic} onChange={e => setForm((f:any)=>({...f,cnic:e.target.value}))} className="form-input"/>
              </div>
              <div><label className="form-label">Role</label>
                <select value={form.roleId} onChange={e => setForm((f:any)=>({...f,roleId:Number(e.target.value)}))} className="form-input">
                  {roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              </div>
            </div>
          ) : (
            <dl className="space-y-3">
              {[
                { icon: Phone,      label: 'Phone',    value: emp.phone      },
                { icon: Mail,       label: 'Email',    value: emp.email      },
                { icon: User,       label: 'CNIC',     value: emp.cnic       },
                { icon: Calendar,   label: 'Hired',    value: formatDate(emp.hireDate) },
                { icon: Building2,  label: 'Branch',   value: emp.branch?.name },
                { icon: Shield,     label: 'Role',     value: emp.role?.name },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-start gap-3 text-sm">
                  <Icon className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0"/>
                  <div>
                    <p className="text-xs text-gray-400">{label}</p>
                    <p className="font-medium text-gray-800">{value || '—'}</p>
                  </div>
                </div>
              ))}
            </dl>
          )}
        </div>

        {/* Role & Access info */}
        <div className="md:col-span-2 space-y-4">
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <h2 className="font-semibold text-gray-700 mb-4 text-sm uppercase tracking-wide flex items-center gap-2">
              <Shield className="w-4 h-4 text-blue-600"/>Role & Permissions
            </h2>
            <div className="flex items-center gap-3 mb-4">
              <span className={`text-sm px-3 py-1.5 rounded-lg font-semibold ${roleColors[emp.role?.name] ?? 'bg-gray-100 text-gray-600'}`}>
                {emp.role?.name}
              </span>
              <p className="text-sm text-gray-500">{emp.role?.description || 'No description'}</p>
            </div>
            {emp.role?.permissions?.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {emp.role.permissions.map((rp: any) => (
                  <span key={rp.permissionId ?? rp.id} className="text-xs bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full border border-blue-100">
                    {rp.permission?.name ?? rp.name}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <h2 className="font-semibold text-gray-700 mb-3 text-sm uppercase tracking-wide flex items-center gap-2">
              <Building2 className="w-4 h-4 text-blue-600"/>Branch Assignment
            </h2>
            {emp.branch ? (
              <div className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Building2 className="w-5 h-5 text-blue-600"/>
                </div>
                <div>
                  <p className="font-semibold text-gray-900">{emp.branch.name}</p>
                  <p className="text-sm text-gray-500">{emp.branch.city} · {emp.branch.phone}</p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-400">No branch assigned</p>
            )}
          </div>
        </div>
      </div>
      <ActionDialog open={confirmDeactivate} title="Deactivate employee" description="This employee will immediately lose system access." confirmLabel="Deactivate" tone="danger" onCancel={()=>setConfirmDeactivate(false)} onSubmit={async()=>{setConfirmDeactivate(false);await handleDeactivate()}} />
    </div>
  )
}
