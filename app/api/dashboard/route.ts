import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { startOfMonth, endOfMonth, startOfDay, subMonths } from 'date-fns'
import { jsonSafe } from '@/lib/json-safe'
import { requireActor } from '@/lib/api-security'
import { apiError } from '@/lib/api-response'
import { generateOverdueNotifications } from '@/lib/sql-procedures'

export async function GET() {
  try {
  await requireActor('view_dashboard')
  await generateOverdueNotifications()
  const now       = new Date()
  const som       = startOfMonth(now)
  const eom       = endOfMonth(now)
  // ✅ T6: lastmonth correctly scoped
  const lastStart = startOfMonth(subMonths(now, 1))
  const lastEnd   = endOfMonth(subMonths(now, 1))

  const [
    totalVehicles, availableVehicles, rentedVehicles,
    thisMonthBookings, lastMonthBookings,
    thisMonthRev, lastMonthRev,
    thisMonthExp, lastMonthExp,
    unconfirmedCount,
    overdueBookings,
    maintenanceDue,
    recentBookings, monthlyRevenue,
  ] = await Promise.all([
    prisma.vehicle.count(),
    prisma.vehicle.count({ where: { status: 'Available' } }),
    prisma.vehicle.count({ where: { status: 'Rented' } }),
    prisma.booking.count({ where: { createdAt: { gte: som, lte: eom } } }),
    prisma.booking.count({ where: { createdAt: { gte: lastStart, lte: lastEnd } } }),
    prisma.paymentTransactions.findMany({ where: { status: 'Verified', verifiedAt: { gte: som, lte: eom }, type: { in: ['Payment', 'Refund'] } }, select: { amount: true, type: true } }),
    prisma.paymentTransactions.findMany({ where: { status: 'Verified', verifiedAt: { gte: lastStart, lte: lastEnd }, type: { in: ['Payment', 'Refund'] } }, select: { amount: true, type: true } }),
    prisma.expense.aggregate({ where: { expenseDate: { gte: som, lte: eom } }, _sum: { amount: true } }),
    prisma.expense.aggregate({ where: { expenseDate: { gte: lastStart, lte: lastEnd } }, _sum: { amount: true } }),
    prisma.booking.count({ where: { status: 'Requested' } }),
    // ✅ A1: overdue bookings — endDate passed, not yet completed
    prisma.booking.findMany({
      where: { status: { in: ['CheckedOut', 'ReturnPending'] }, endDate: { lt: now } },
      include: { customer: { select: { fullName: true, phone: true } }, vehicle: { select: { make: true, model: true, registrationNumber: true } } },
      orderBy: { endDate: 'asc' },
      take: 10,
    }),
    // ✅ A5: maintenance due this month
    prisma.maintenanceRecord.findMany({
      where: { scheduledDate: { gte: som, lte: eom }, status: { not: 'Completed' } },
      include: { vehicle: { select: { make: true, model: true, registrationNumber: true } } },
      take: 5,
    }),
    prisma.booking.findMany({
      where:   { createdAt: { gte: som } },
      include: { customer: true, vehicle: true, payment: true },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),
    // Monthly revenue last 6 months
    Promise.all(Array.from({ length: 6 }, async (_, i) => {
      const d   = subMonths(now, 5 - i)
      const s   = startOfMonth(d)
      const e   = endOfMonth(d)
      const rows = await prisma.paymentTransactions.findMany({ where: { status: 'Verified', verifiedAt: { gte: s, lte: e }, type: { in: ['Payment', 'Refund'] } }, select: { amount: true, type: true } })
      return { month: d.toLocaleString('default', { month: 'short' }), revenue: rows.reduce((sum, row) => sum + (row.type === 'Payment' ? Number(row.amount) : -Number(row.amount)), 0) }
    })),
  ])

  const thisMRev = thisMonthRev.reduce((sum, row) => sum + (row.type === 'Payment' ? Number(row.amount) : -Number(row.amount)), 0)
  const lastMRev = lastMonthRev.reduce((sum, row) => sum + (row.type === 'Payment' ? Number(row.amount) : -Number(row.amount)), 0)
  const thisMExp = Number(thisMonthExp._sum.amount ?? 0)
  const lastMExp = Number(lastMonthExp._sum.amount ?? 0)

  return NextResponse.json(jsonSafe({
    kpi: {
      totalVehicles, availableVehicles, rentedVehicles,
      thisMonthBookings, lastMonthBookings,
      unconfirmedCount, overdueCount: overdueBookings.length,
    },
    financial: { thisMonthRev: thisMRev, lastMonthRev: lastMRev, thisMonthExp: thisMExp, lastMonthExp: lastMExp },
    overdueBookings,
    maintenanceDue,
    recentBookings,
    monthlyRevenue,
  }))
  } catch (error) { return apiError(error) }
}
