const configs: Record<string, string> = {
  Available:        'bg-green-100 text-green-700',
  Rented:           'bg-blue-100 text-blue-700',
  OutOfOrder:       'bg-red-100 text-red-700',
  UnderMaintenance: 'bg-amber-100 text-amber-700',
  Confirmed:        'bg-green-100 text-green-700',
  Unconfirmed:      'bg-amber-100 text-amber-700',
  Cancelled:        'bg-red-100 text-red-700',
  Completed:        'bg-gray-100 text-gray-600',
  Paid:             'bg-green-100 text-green-700',
  Unpaid:           'bg-red-100 text-red-700',
  Partial:          'bg-amber-100 text-amber-700',
  Scheduled:        'bg-blue-100 text-blue-700',
  InProgress:       'bg-purple-100 text-purple-700',
  Requested:        'bg-amber-100 text-amber-700',
  Approved:         'bg-blue-100 text-blue-700',
  Rejected:         'bg-red-100 text-red-700',
  ReadyForCheckout: 'bg-cyan-100 text-cyan-700',
  CheckedOut:       'bg-indigo-100 text-indigo-700',
  ReturnPending:    'bg-orange-100 text-orange-700',
  Verified:         'bg-green-100 text-green-700',
  PartiallyRefunded:'bg-purple-100 text-purple-700',
  Refunded:         'bg-gray-100 text-gray-700',
  Fit:              'bg-green-100 text-green-700',
  Unfit:            'bg-red-100 text-red-700',
  PendingInspection:'bg-amber-100 text-amber-700',
}

export function StatusBadge({ status }: { status: string }) {
  const labels:Record<string,string>={OutOfOrder:'Out of Order',OutOfService:'Out of Service',UnderMaintenance:'Maintenance',MaintenanceHold:'Maintenance Hold',PendingInspection:'Pending Inspection',ReadyForCheckout:'Ready for Checkout',ReturnPending:'Return Pending',DriverPending:'Driver Pending',SelfDrive:'Self-drive',WithDriver:'With Driver',InProgress:'In Progress',PartiallyRefunded:'Partially Refunded'}
  const label = labels[status]||status
  return (
    <span className={`inline-flex shrink-0 self-start items-center whitespace-nowrap text-xs leading-none px-2.5 py-1 rounded-full font-semibold ${configs[status] || 'bg-gray-100 text-gray-600'}`}>
      {label}
    </span>
  )
}
