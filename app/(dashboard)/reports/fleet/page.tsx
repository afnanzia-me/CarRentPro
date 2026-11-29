'use client'

import { useState, useEffect } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { formatPKR } from '@/lib/utils'

export default function FleetReportPage() {
  const [vehicles, setVehicles] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/vehicles?pageSize=100')
      .then(res => res.json())
      .then(json => { setVehicles(json.data ?? []); setLoading(false) })
  }, [])

  return (
    <div className="page-wrapper">
      <PageHeader title="Fleet Report" subtitle="Detailed vehicle inventory and status"
        breadcrumbs={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'Reports', href: '#' }, { label: 'Fleet' }]}
      />

      {loading ? <div className="text-gray-500">Loading...</div> : (
        <div className="card p-0 overflow-hidden">
          <table className="data-table">
            <thead>
              <tr>
                <th>Vehicle Info</th><th>Plate Number</th><th>Category</th>
                <th>Daily Rate</th><th>Current Status</th><th>Mileage</th>
              </tr>
            </thead>
            <tbody>
              {vehicles.map((v) => (
                <tr key={v.id}>
                  <td>
                    <div className="font-medium">{v.year} {v.make} {v.model}</div>
                    <div className="text-xs text-gray-500">{v.color} · {v.fuelType} · {v.transmission}</div>
                  </td>
                  <td className="font-mono text-sm">{v.plateNumber}</td>
                  <td><span className="text-xs bg-gray-100 px-2 py-0.5 rounded-full">{v.category}</span></td>
                  <td className="font-semibold text-gray-700">{formatPKR(v.dailyRate)}</td>
                  <td><StatusBadge status={v.status} /></td>
                  <td className="text-sm text-gray-600">{v.mileage ? `${v.mileage.toLocaleString()} km` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
