import { NextResponse, type NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { ReturnSchema } from '@/lib/validations'
import { requireActor, requireEmployee, ApiError } from '@/lib/api-security'
import { apiError } from '@/lib/api-response'
import { writeAudit } from '@/lib/audit'
import { jsonSafe } from '@/lib/json-safe'

export async function GET() {
  try {
    await requireActor('process_return')
    const data = await prisma.return.findMany({ include: { booking: { include: { customer: true, vehicle: true } }, processedBy: true }, orderBy: { actualReturnDate: 'desc' } })
    return NextResponse.json(jsonSafe({ data }))
  } catch (error) { return apiError(error) }
}

export async function POST(req: NextRequest) {
  try {
    const actor = await requireActor('process_return')
    const employee = requireEmployee(actor)
    const raw = await req.json()
    const parsed = ReturnSchema.safeParse({ ...raw, returnDate: raw.returnDate || new Date().toISOString() })
    if (!parsed.success) return NextResponse.json({ error: 'Validation failed', issues: parsed.error.flatten() }, { status: 400 })
    const body = parsed.data
    const result = await prisma.$transaction(async tx => {
      const booking = await tx.booking.findUnique({ where: { id: body.bookingId }, include: { vehicle: true, payment: { include: { PaymentTransactions: true } }, returnRecord: true } })
      if (!booking) throw new ApiError(404, 'Booking not found', 'NOT_FOUND')
      if (booking.returnRecord) throw new ApiError(409, 'Booking has already been returned', 'ALREADY_RETURNED')
      if (booking.status !== 'CheckedOut') throw new ApiError(409, 'Only a checked-out rental can be returned', 'INVALID_RETURN_STATE')
      await tx.$queryRaw`EXEC sp_getapplock @Resource=${`Vehicle:${booking.vehicleId}`}, @LockMode='Exclusive', @LockOwner='Transaction', @LockTimeout=5000`
      const returnDate = new Date(body.returnDate), elapsed = returnDate.getTime() - booking.endDate.getTime()
      const lateDays = Math.max(0, Math.ceil(elapsed / 86400000))
      if (lateDays > 0 && booking.lateFeeRateSnapshot == null) throw new ApiError(409, 'Legacy booking has no approved late-fee snapshot; record an explicit reviewed adjustment instead', 'LEGACY_POLICY_REVIEW')
      const lateRate = Number(booking.lateFeeRateSnapshot ?? 0)
      const lateFee = Number((lateDays * Number(booking.vehicle.dailyRate) * lateRate).toFixed(2))
      const damageCharge = Number(body.damageCharge || 0)
      const ret = await tx.return.create({ data: { bookingId: booking.id, actualReturnDate: returnDate, lateDays, lateFee, damageCharge, vehicleCondition: body.damageNotes || 'Pending inspection', fuelLevelIn: body.fuelLevel || null, odometerIn: body.returnMileage || null, processedById: employee.id, notes: body.notes || null, returnStatus: 'PendingInspection' } })
      if (booking.payment) {
        for (const [kind, amount] of [['late',lateFee],['damage',damageCharge]] as const) if (amount > 0) await tx.paymentTransactions.create({ data: { paymentId: booking.payment.id, type: 'Charge', amount, status: 'Verified', verifiedByEmployeeId: employee.id, verifiedAt: new Date(), idempotencyKey: `return-${kind}:${ret.id}` } })
        const charges = booking.payment.PaymentTransactions.filter(x => x.status === 'Verified' && x.type === 'Charge').reduce((n,x)=>n+Number(x.amount),0) + lateFee + damageCharge
        const credits = booking.payment.PaymentTransactions.filter(x => x.status === 'Verified' && x.type === 'Credit').reduce((n,x)=>n+Number(x.amount),0)
        const paid = booking.payment.PaymentTransactions.filter(x => x.status === 'Verified' && x.type === 'Payment').reduce((n,x)=>n+Number(x.amount),0)
        const refunds = booking.payment.PaymentTransactions.filter(x => x.status === 'Verified' && x.type === 'Refund').reduce((n,x)=>n+Number(x.amount),0)
        const due = charges - credits, outstanding = Math.max(due - (paid-refunds),0)
        await tx.payment.update({ where: { id: booking.payment.id }, data: { amountDue: due, amountPaid: paid, refundedAmount: refunds, status: outstanding===0?'Paid':paid>0?'Partial':'Unpaid', reconciledAt: new Date() } })
      }
      await tx.booking.update({ where: { id: booking.id }, data: { status: 'ReturnPending', returnAuthorizedAt: new Date(), returnAuthorizedByEmployeeId: employee.id } })
      await tx.vehicle.update({ where: { id: booking.vehicleId }, data: { status: 'InspectionDue', fitnessStatus: 'PendingInspection', currentOdometer: body.returnMileage || undefined, version: { increment: 1 } } })
      await tx.bookingLog.create({ data: { bookingId: booking.id, action: 'ReturnPendingInspection', detail: `Late days ${lateDays}; late charge PKR ${lateFee.toFixed(2)}`, userId: actor.userId } })
      await writeAudit(tx, { userId: actor.userId, action: 'return.record', entityType: 'Return', entityId: ret.id })
      return { ret, lateDays, lateFee, damageCharge }
    }, { isolationLevel: 'Serializable' })
    return NextResponse.json(jsonSafe({ data: result }))
  } catch (error) { return apiError(error) }
}
