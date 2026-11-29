'use client'
import { useState, useEffect } from 'react'
import { Shield, Users, Edit2, Plus, Check } from 'lucide-react'
import { toast } from 'sonner'

const ALL_PERMISSIONS = [
  { name: 'view_dashboard',   label: 'View Dashboard',   module: 'Dashboard' },
  { name: 'manage_vehicles',  label: 'Manage Vehicles',  module: 'Fleet'     },
  { name: 'view_vehicles',    label: 'View Vehicles',    module: 'Fleet'     },
  { name: 'create_booking',   label: 'Create Booking',   module: 'Bookings'  },
  { name: 'cancel_booking',   label: 'Cancel Booking',   module: 'Bookings'  },
  { name: 'view_bookings',    label: 'View Bookings',    module: 'Bookings'  },
  { name: 'process_return',   label: 'Process Return',   module: 'Returns'   },
  { name: 'record_payment',   label: 'Record Payment',   module: 'Payments'  },
  { name: 'view_payments',    label: 'View Payments',    module: 'Payments'  },
  { name: 'add_customer',     label: 'Add Customer',     module: 'Customers' },
  { name: 'view_customers',   label: 'View Customers',   module: 'Customers' },
  { name: 'manage_employees', label: 'Manage Employees', module: 'Employees' },
  { name: 'manage_roles',     label: 'Manage Roles',     module: 'Roles'     },
  { name: 'view_reports',     label: 'View Reports',     module: 'Reports'   },
  { name: 'export_data',      label: 'Export Data',      module: 'Reports'   },
]
const MODULES = Array.from(new Set(ALL_PERMISSIONS.map(p => p.module)))

export default function RolesPage() {
  const [roles,       setRoles]       = useState<any[]>([])
  const [selected,    setSelected]    = useState<any>(null)
  const [permissions, setPermissions] = useState<string[]>([])
  const [loading,     setLoading]     = useState(true)
  const [saving,      setSaving]      = useState(false)
  const [showAdd,     setShowAdd]     = useState(false)
  const [newRole,     setNewRole]     = useState({ name: '', description: '' })

  const fetchRoles = () => {
    fetch('/api/roles')
      .then(r => r.json())
      .then(d => { setRoles(d.data ?? []); setLoading(false) })
  }

  useEffect(() => { fetchRoles() }, [])

  function selectRole(role: any) {
    setSelected(role)
    setPermissions(role.permissions?.map((rp: any) => rp.permission?.name || rp.name) || [])
  }

  async function savePermissions() {
    setSaving(true)
    const r = await fetch(`/api/roles/${selected.id}/permissions`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ permissions }),
    })
    setSaving(false)
    if (r.ok) { toast.success('Permissions saved'); fetchRoles() }
    else toast.error('Failed to save')
  }

  async function addRole() {
    if (!newRole.name) return
    const r = await fetch('/api/roles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newRole),
    })
    if (r.ok) {
      toast.success('Role created')
      fetchRoles()
      setShowAdd(false)
      setNewRole({ name: '', description: '' })
    } else toast.error('Failed to create role')
  }

  const roleColors: Record<string, string> = {
    'Manager':            'bg-purple-100 text-purple-700',
    'Operator':           'bg-blue-100 text-blue-700',
    'Head of Department': 'bg-indigo-100 text-indigo-700',
    'Car Owner':          'bg-green-100 text-green-700',
    'General User':       'bg-gray-100 text-gray-600',
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Roles &amp; Permissions</h1>
          <p className="text-sm text-gray-500">Manage access control for system users</p>
        </div>
        <button onClick={() => setShowAdd(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium">
          <Plus className="w-4 h-4" /> Add Role
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Roles Table */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
            <Shield className="w-4 h-4 text-blue-600" />
            <h2 className="font-semibold text-gray-800">System Roles</h2>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-xs uppercase">
                <th className="px-4 py-3 text-left">Role Name</th>
                <th className="px-4 py-3 text-center">Users</th>
                <th className="px-4 py-3 text-center">Perms</th>
                <th className="px-4 py-3 text-center">Edit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading
                ? Array(5).fill(0).map((_, i) => (
                    <tr key={i}><td colSpan={4} className="px-4 py-4">
                      <div className="h-4 bg-gray-100 rounded animate-pulse" />
                    </td></tr>
                  ))
                : roles.map(role => (
                    <tr key={role.id} onClick={() => selectRole(role)}
                      className={`cursor-pointer hover:bg-blue-50 transition ${selected?.id === role.id ? 'bg-blue-50 border-l-2 border-l-blue-600' : ''}`}>
                      <td className="px-4 py-3.5">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${roleColors[role.name] || 'bg-gray-100 text-gray-600'}`}>
                          {role.name}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <span className="flex items-center justify-center gap-1 text-gray-600">
                          <Users className="w-3 h-3" />{role._count?.employees || 0}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-center text-gray-600">{role.permissions?.length || 0}</td>
                      <td className="px-4 py-3.5 text-center">
                        <button onClick={e => { e.stopPropagation(); selectRole(role) }}
                          className="text-blue-600 hover:bg-blue-50 p-1 rounded">
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>

        {/* Permission Matrix */}
        <div className="lg:col-span-3 bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          {!selected ? (
            <div className="flex flex-col items-center justify-center h-full py-20 text-gray-400">
              <Shield className="w-12 h-12 mb-3 text-gray-200" />
              <p className="font-medium">Select a role to manage permissions</p>
              <p className="text-sm mt-1">Click any role from the left panel</p>
            </div>
          ) : (
            <>
              <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h2 className="font-semibold text-gray-800">
                    Permissions for: <span className="text-blue-600">{selected.name}</span>
                  </h2>
                  <p className="text-xs text-gray-400 mt-0.5">{permissions.length} of {ALL_PERMISSIONS.length} enabled</p>
                </div>
                <button onClick={savePermissions} disabled={saving}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium disabled:opacity-60">
                  {saving ? 'Saving...' : 'Save Permissions'}
                </button>
              </div>
              <div className="p-5 space-y-5 max-h-[500px] overflow-y-auto">
                {MODULES.map(mod => (
                  <div key={mod}>
                    <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">{mod}</h3>
                    <div className="space-y-1">
                      {ALL_PERMISSIONS.filter(p => p.module === mod).map(perm => {
                        const enabled = permissions.includes(perm.name)
                        return (
                          <label key={perm.name}
                            onClick={() => setPermissions(prev =>
                              prev.includes(perm.name) ? prev.filter(p => p !== perm.name) : [...prev, perm.name]
                            )}
                            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition ${enabled ? 'bg-blue-50 border border-blue-100' : 'hover:bg-gray-50 border border-transparent'}`}>
                            <div className={`w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 transition ${enabled ? 'bg-blue-600 border-blue-600' : 'border-gray-300'}`}>
                              {enabled && <Check className="w-3 h-3 text-white" />}
                            </div>
                            <span className={`text-sm ${enabled ? 'text-blue-800 font-medium' : 'text-gray-600'}`}>{perm.label}</span>
                          </label>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {showAdd && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl">
            <h2 className="font-bold text-lg mb-4">Add New Role</h2>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Role Name *</label>
                <input value={newRole.name} onChange={e => setNewRole(n => ({ ...n, name: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea value={newRole.description} onChange={e => setNewRole(n => ({ ...n, description: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 h-20 resize-none" />
              </div>
            </div>
            <div className="flex gap-3 mt-5">
              <button onClick={() => setShowAdd(false)} className="flex-1 py-2 border border-gray-200 rounded-lg text-sm hover:bg-gray-50">Cancel</button>
              <button onClick={addRole} disabled={!newRole.name} className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
                Create Role
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
