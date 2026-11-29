import { NextResponse, type NextRequest } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { subMonths, startOfMonth, endOfMonth, format } from 'date-fns'
import { jsonSafe } from '@/lib/json-safe'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const now = new Date()

  const monthlyData = await Promise.all(
    Array.from({ length: 12 }, async (_, i) => {
      const d     = subMonths(now, 11 - i)
      const start = startOfMonth(d)
      const end   = endOfMonth(d)

      const [rev, exp, work, legacy, bookingCount] = await Promise.all([
        // ✅ F6: use createdAt as fallback when paymentDate is null
        prisma.paymentTransactions.findMany({
          where: { status: 'Verified', verifiedAt: { gte: start, lte: end }, type: { in: ['Payment', 'Refund'] } },
          select: { amount: true, type: true },
        }),
        prisma.expense.aggregate({
          where: { expenseDate: { gte: start, lte: end } },
          _sum: { amount: true },
        }),
        prisma.workOrders.findMany({where:{status:'Completed',actualEnd:{gte:start,lte:end}},include:{WorkOrderParts:true}}),
        prisma.maintenanceRecord.aggregate({where:{workOrderId:null,status:'Completed',completedDate:{gte:start,lte:end}},_sum:{cost:true}}),
        prisma.booking.count({ where: { createdAt: { gte: start, lte: end } } }),
      ])

      const revenue  = rev.reduce((sum, row) => sum + (row.type === 'Payment' ? Number(row.amount) : -Number(row.amount)), 0)
      const operatingExpenses=Number(exp._sum.amount??0),maintenanceCosts=work.reduce((s,w)=>s+Number(w.laborCost)+w.WorkOrderParts.reduce((p,x)=>p+Number(x.quantityUsed)*Number(x.unitCostSnapshot),0),0)+Number(legacy._sum.cost??0),expenses=operatingExpenses+maintenanceCosts
      return { month: format(d, 'MMM yy'), revenue, expenses, operatingExpenses, maintenanceCosts, profit: revenue - expenses, bookingCount }
    })
  )

  const fleetUtilization = await prisma.vehicle.findMany({
    include: { _count: { select: { bookings: true } } },
    orderBy: { createdAt: 'asc' },
  })

  // ✅ F4: Revenue per vehicle
  const verifiedPayments = await prisma.paymentTransactions.findMany({
    where: { status: 'Verified', type: { in: ['Payment', 'Refund'] } },
    select: { amount: true, type: true, Payments: { select: { booking: { select: { vehicleId: true } } } } },
  })
  const revenueByVehicle = verifiedPayments.reduce((map, row) => {
    const vehicleId = row.Payments.booking.vehicleId
    map.set(vehicleId, (map.get(vehicleId) || 0) + (row.type === 'Payment' ? Number(row.amount) : -Number(row.amount)))
    return map
  }, new Map<number, number>())
  const bookingCounts = await prisma.booking.groupBy({ by: ['vehicleId'], _count: { id: true } })
  const revenuePerVehicle = Array.from(revenueByVehicle.entries())
    .map(([vehicleId, totalRevenue]) => ({ vehicleId, totalRevenue, bookingCount: bookingCounts.find(row => row.vehicleId === vehicleId)?._count.id || 0 }))
    .sort((a, b) => b.totalRevenue - a.totalRevenue).slice(0, 10)

  const vehicleIds = revenuePerVehicle.map(r => r.vehicleId)
  const vehicles = await prisma.vehicle.findMany({
    where: { id: { in: vehicleIds } },
    select: { id: true, make: true, model: true, registrationNumber: true },
  })
  const vehicleMap = Object.fromEntries(vehicles.map(v => [v.id, v]))

  const revenuePerVehicleEnriched = revenuePerVehicle.map(r => ({
    ...vehicleMap[r.vehicleId],
    totalRevenue: r.totalRevenue,
    bookingCount: r.bookingCount,
  }))

  return NextResponse.json(jsonSafe({ data: { monthlyData, fleetUtilization, revenuePerVehicle: revenuePerVehicleEnriched } }))
}
