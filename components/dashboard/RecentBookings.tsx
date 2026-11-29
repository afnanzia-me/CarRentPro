'use client'

import Link from 'next/link'
import { formatBookingCode, formatDate, formatPKR } from '@/lib/utils'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { ArrowRight } from 'lucide-react'
import type { Booking } from '@/types'

interface RecentBookingsProps {
  bookings: Booking[]
}

export function RecentBookings({ bookings }: RecentBookingsProps) {
  return (
    <div className="card p-0 overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
        <div>
          <h3 className="font-semibold text-gray-800">Recent Bookings</h3>
          <p className="text-xs text-gray-400 mt-0.5">Latest rental activity</p>
        </div>
        <Link
          href="/bookings"
          className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-medium"
        >
          View all <ArrowRight size={12} />
        </Link>
      </div>

      <div className="divide-y divide-gray-50">
        {bookings.length === 0 ? (
          <div className="py-10 text-center text-sm text-gray-400">
            No recent bookings
          </div>
        ) : (
          bookings.map((booking) => (
            <Link
              key={booking.id}
              href={`/bookings/${booking.id}`}
              className="flex items-center gap-3 px-5 py-3.5 hover:bg-gray-50 transition-colors group"
            >
              {/* Avatar */}
              <div className="w-9 h-9 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0 text-blue-600 font-bold text-sm">
                {booking.customer.name.charAt(0).toUpperCase()}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-gray-800 truncate">
                    {booking.customer.name}
                  </p>
                  <StatusBadge status={booking.status} />
                </div>
                <p className="text-xs text-gray-400 mt-0.5 truncate">
                  {booking.vehicle.make} {booking.vehicle.model} · {formatDate(booking.startDate)} → {formatDate(booking.endDate)}
                </p>
              </div>

              {/* Amount */}
              <div className="text-right flex-shrink-0">
                <p className="text-sm font-semibold text-gray-800">
                  {formatPKR(Number(booking.finalAmount))}
                </p>
                <p className="text-xs text-gray-400">{formatBookingCode(booking.id)}</p>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  )
}
