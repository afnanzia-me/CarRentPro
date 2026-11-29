import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const month = parseInt(searchParams.get('month') || String(new Date().getMonth() + 1))
  const year  = parseInt(searchParams.get('year')  || String(new Date().getFullYear()))

  const startDate = new Date(year, month - 1, 1)
  const endDate   = new Date(year, month, 0, 23, 59, 59)

  const [
    totalBookings, completedBookings, cancelledBookings,
    newCustomers, payments, expenses, workOrders, legacyMaintenance,
  ] = await Promise.all([
    prisma.booking.count({ where: { createdAt: { gte: startDate, lte: endDate } } }),
    prisma.booking.count({ where: { createdAt: { gte: startDate, lte: endDate }, status: 'Completed' } }),
    prisma.booking.count({ where: { createdAt: { gte: startDate, lte: endDate }, status: 'Cancelled' } }),
    prisma.customer.count({ where: { createdAt: { gte: startDate, lte: endDate } } }),
    prisma.paymentTransactions.findMany({
      where: { status: 'Verified', verifiedAt: { gte: startDate, lte: endDate }, type: { in: ['Payment', 'Refund'] } },
      select: { amount: true, method: true, type: true },
    }),
    prisma.expense.findMany({
      where: { expenseDate: { gte: startDate, lte: endDate } },
      select: { amount: true, expenseType: true },
    }),
    prisma.workOrders.findMany({where:{status:'Completed',actualEnd:{gte:startDate,lte:endDate}},include:{WorkOrderParts:true}}),
    prisma.maintenanceRecord.findMany({where:{workOrderId:null,status:'Completed',completedDate:{gte:startDate,lte:endDate}},select:{cost:true}}),
  ])

  const totalRevenue  = payments.reduce((sum, row) => sum + (row.type === 'Payment' ? Number(row.amount) : -Number(row.amount)), 0)
  const operatingExpenses = expenses.reduce((s, e) => s + Number(e.amount), 0)
  const maintenanceCosts = workOrders.reduce((s,w)=>s+Number(w.laborCost)+w.WorkOrderParts.reduce((p,x)=>p+Number(x.quantityUsed)*Number(x.unitCostSnapshot),0),0)+legacyMaintenance.reduce((s,x)=>s+Number(x.cost||0),0)
  const totalExpenses = operatingExpenses + maintenanceCosts
  const netProfit     = totalRevenue - totalExpenses

  // Expense breakdown with UI-friendly name
  const expenseMapped = expenses.map(e => ({ ...e, category: e.expenseType }))

  return NextResponse.json({
    data: {
      totalRevenue,
      totalExpenses,
      operatingExpenses,
      maintenanceCosts,
      netProfit,
      totalBookings,
      completedBookings,
      cancelledBookings,
      newCustomers,
      payments: { count: payments.length, total: totalRevenue },
      expenses: expenseMapped,
    },
  })
}
