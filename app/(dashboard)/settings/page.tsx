'use client'

import { useState } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Save, Lock, CheckCircle, AlertCircle } from 'lucide-react'
import { useSession } from 'next-auth/react'

export default function SettingsPage() {
  const { data: session } = useSession()

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword,     setNewPassword]     = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [pwLoading,       setPwLoading]       = useState(false)
  const [pwMessage,       setPwMessage]       = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const handlePasswordChange = async () => {
    setPwMessage(null)
    if (!currentPassword || !newPassword || !confirmPassword) {
      setPwMessage({ type: 'error', text: 'All fields are required' })
      return
    }
    if (newPassword !== confirmPassword) {
      setPwMessage({ type: 'error', text: 'New passwords do not match' })
      return
    }
    if (newPassword.length < 6) {
      setPwMessage({ type: 'error', text: 'New password must be at least 6 characters' })
      return
    }

    setPwLoading(true)
    const res = await fetch('/api/settings', {
      method:  'PUT',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ type: 'password', currentPassword, newPassword }),
    })
    const data = await res.json()
    setPwLoading(false)

    if (res.ok) {
      setPwMessage({ type: 'success', text: 'Password updated successfully' })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } else {
      setPwMessage({ type: 'error', text: data.error || 'Failed to update password' })
    }
  }

  return (
    <div className="page-wrapper max-w-4xl">
      <PageHeader title="Settings" subtitle="System configurations and profile" />

      <div className="grid md:grid-cols-3 gap-6">
        {/* Sidebar nav */}
        <div className="md:col-span-1 space-y-1">
          <button className="w-full text-left px-4 py-2.5 rounded-lg bg-blue-50 text-blue-700 font-medium text-sm">
            Profile
          </button>
          <button className="w-full text-left px-4 py-2.5 rounded-lg text-gray-600 hover:bg-gray-50 font-medium text-sm transition-colors">
            Security
          </button>
          <button className="w-full text-left px-4 py-2.5 rounded-lg text-gray-600 hover:bg-gray-50 font-medium text-sm transition-colors">
            Notifications
          </button>
        </div>

        <div className="md:col-span-2 space-y-6">
          {/* Profile card — read only (session info) */}
          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Save size={18} /> Profile Information
            </h3>
            <div className="flex gap-4 items-center mb-6">
              <div className="w-20 h-20 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 text-2xl font-bold">
                {session?.user?.name?.[0]?.toUpperCase() || 'U'}
              </div>
              <div>
                <p className="font-semibold text-gray-900">{session?.user?.name}</p>
                <p className="text-sm text-gray-500">{session?.user?.email}</p>
                <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium mt-1 inline-block">
                  {(session?.user as any)?.role}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="form-label">Full Name</label>
                <input type="text" defaultValue={session?.user?.name || ''} readOnly
                  className="form-input bg-gray-50 cursor-default" />
              </div>
              <div>
                <label className="form-label">Email Address</label>
                <input type="email" defaultValue={session?.user?.email || ''} readOnly
                  className="form-input bg-gray-50 cursor-default" />
              </div>
              <div>
                <label className="form-label">Role</label>
                <input type="text" defaultValue={(session?.user as any)?.role || ''} readOnly
                  className="form-input bg-gray-50 cursor-default" />
              </div>
              <div>
                <label className="form-label">Branch</label>
                <input type="text" defaultValue={(session?.user as any)?.branchName || 'All Branches'} readOnly
                  className="form-input bg-gray-50 cursor-default" />
              </div>
            </div>
            <p className="text-xs text-gray-400 mt-3">Contact your administrator to update profile information.</p>
          </div>

          {/* Password change */}
          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Lock size={18} /> Change Password
            </h3>

            {pwMessage && (
              <div className={`flex items-center gap-2 p-3 rounded-lg text-sm mb-4 ${
                pwMessage.type === 'success'
                  ? 'bg-green-50 text-green-700 border border-green-200'
                  : 'bg-red-50 text-red-700 border border-red-200'
              }`}>
                {pwMessage.type === 'success'
                  ? <CheckCircle size={16} />
                  : <AlertCircle size={16} />}
                {pwMessage.text}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="form-label">Current Password</label>
                <input type="password" value={currentPassword}
                  onChange={e => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password" className="form-input" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">New Password</label>
                  <input type="password" value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    placeholder="Min. 6 characters" className="form-input" />
                </div>
                <div>
                  <label className="form-label">Confirm New Password</label>
                  <input type="password" value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    placeholder="Repeat new password" className="form-input" />
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button onClick={handlePasswordChange} disabled={pwLoading}
                className="btn btn-primary disabled:opacity-60">
                {pwLoading ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </div>

          {/* System info */}
          <div className="card bg-gray-50/50">
            <h3 className="font-semibold text-gray-700 mb-3 text-sm uppercase tracking-wide">System Info</h3>
            <dl className="space-y-2 text-sm">
              {[
                { label: 'Application',  value: 'CarRent Pro v1.0' },
                { label: 'Framework',    value: 'Next.js 14 (App Router)' },
                { label: 'Database',     value: 'SQL Server (Prisma ORM)' },
                { label: 'Environment',  value: process.env.NODE_ENV || 'development' },
              ].map(({ label, value }) => (
                <div key={label} className="flex justify-between">
                  <dt className="text-gray-500">{label}</dt>
                  <dd className="font-mono text-gray-700 text-xs bg-gray-100 px-2 py-0.5 rounded">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </div>
  )
}
