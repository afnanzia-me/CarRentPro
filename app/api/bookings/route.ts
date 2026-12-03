import { randomUUID } from 'crypto'
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { BookingSchema } from '@/lib/validations'
import { requireActor, requireEmployee, ApiError } from '@/lib/api-security'
import { apiError } from '@/lib/api-response'
import { writeAudit } from '@/lib/audit'
import { jsonSafe } from '@/lib/json-safe'

export async function GET(req: Request) {
  try {
    await requireActor('view_bookings')
    const { searchParams } = new URL(req.url)
    const month = Number(searchParams.get('month') || new Date().getMonth() + 1)
    const year = Number(searchParams.get('year') || new Date().getFullYear())
    const status = searchParams.get('status')
    const search = searchParams.get('search')
    const pageSize = Math.min(200, Math.max(1, Number(searchParams.get('pageSize') || 200)))
    const noFilter = searchParams.get('noFilter') === 'true'
    const start = new Date(year, month - 1, 1), end = new Date(year, month, 0, 23, 59, 59)
    const data = await prisma.booking.findMany({
      where: {
        ...(noFilter ? {} : { createdAt: { gte: start, lte: end } }),
        ...(status && status !== 'All' ? { status } : {}),
        ...(search ? { OR: [{ bookingCode: { contains: search } }, { customer: { fullName: { contains: search } } }, { vehicle: { registrationNumber: { contains: search } } }] } : {}),
      },
      include: { customer: true, vehicle: true, payment: {include:{PaymentTransactions:true}}, processedBy: true }, orderBy: { createdAt: 'desc' }, take: pageSize,
    })
    return NextResponse.json(jsonSafe({ data, total: data.length }))
  } catch (error) { return apiError(error) }
}

export async function POST(req: Request) {
  try {
    const actor = await requireActor('create_booking')
    const employee = requireEmployee(actor)
    const raw = await req.json()
    const parsed = BookingSchema.safeParse(raw)
    if (!parsed.success) return NextResponse.json({ error: 'Validation failed', issues: parsed.error.flatten() }, { status: 400 })
    const body = parsed.data
    const startDate = new Date(body.startDate), endDate = new Date(body.endDate)
    const totalDays = Math.ceil((endDate.getTime() - startDate.getTime()) / 86400000)
    const booking = await prisma.$transaction(async tx => {
      await tx.$queryRaw`EXEC sp_getapplock @Resource=${`Vehicle:${body.vehicleId}`}, @LockMode='Exclusive', @LockOwner='Transaction', @LockTimeout=5000`
      const vehicle = await tx.vehicle.findUnique({ where: { id: body.vehicleId } })
      if (!vehicle) throw new ApiError(404, 'Vehicle not found', 'NOT_FOUND')
      const branchCount = await tx.branch.count({ where:{ id:{ in:[body.pickupBranchId,body.returnBranchId] }, isActive:true } })
      if (branchCount !== new Set([body.pickupBranchId,body.returnBranchId]).size) throw new ApiError(400, 'Pickup and return branches must be active')
      if (vehicle.fitnessStatus !== 'Fit' || ['Retired','OutOfService'].includes(vehicle.status)) throw new ApiError(409, 'Vehicle is not cleared for booking', 'VEHICLE_UNSAFE')
      const conflict = await tx.booking.findFirst({ where: { vehicleId: body.vehicleId, status: { in: ['Requested','Approved','DriverPending','ReadyForCheckout','CheckedOut','ReturnPending','Confirmed','Unconfirmed'] }, startDate: { lt: endDate }, endDate: { gt: startDate } } })
      if (conflict) throw new ApiError(409, 'Vehicle is unavailable for the selected dates', 'SCHEDULE_CONFLICT')
      const maintenanceConflict = await tx.workOrders.findFirst({ where:{ vehicleId:body.vehicleId, status:{ in:['Scheduled','InProgress','AwaitingInspection','Rework'] }, scheduledStart:{ lt:endDate }, scheduledEnd:{ gt:startDate } } })
      if (maintenanceConflict) throw new ApiError(409, 'Vehicle is unavailable during scheduled maintenance', 'SCHEDULE_CONFLICT')
      const policies = await tx.policySettings.findMany()
      const val = (key: string) => {
        const value = policies.find(p => p.key === key)?.decimalValue
        if (value == null) throw new ApiError(500, `Required policy is missing: ${key}`, 'POLICY_MISSING')
        return Number(value)
      }
      const base = Number((Number(vehicle.dailyRate) * totalDays).toFixed(2))
      const surcharge = body.driverRequired ? Number((val('driver_surcharge_per_day') * totalDays).toFixed(2)) : 0
      const total = base + surcharge
      const created = await tx.booking.create({ data: {
        bookingCode: `BOK-${randomUUID().slice(0,8).toUpperCase()}`, customerId: body.customerId, vehicleId: body.vehicleId,
        startDate, endDate, totalDays, totalAmount: total, securityDeposit: Number((base * val('security_deposit_rate')).toFixed(2)),
        status: 'Requested', rentalMode: body.driverRequired ? 'WithDriver' : 'SelfDrive', pickupBranchId:body.pickupBranchId, returnBranchId:body.returnBranchId, processedById: employee.id, notes: body.notes || null,
        lateFeeRateSnapshot: val('late_fee_rate'), advancePaymentRateSnapshot: val('advance_payment_rate'), depositRateSnapshot: val('security_deposit_rate'), cancellationFreeHoursSnapshot: val('cancellation_free_hours'), lateCancellationRateSnapshot: val('late_cancellation_rate'), driverSurchargePerDaySnapshot: val('driver_surcharge_per_day'), agreedDailyRateSnapshot:Number(vehicle.dailyRate), currencySnapshot: 'PKR',
      } })
      const payment = await tx.payment.create({ data: { bookingId: created.id, amountPaid: 0, amountDue: total, refundedAmount: 0, paymentMethod: raw.paymentMethod || 'NotRecorded', status: 'Unpaid', receivedById: employee.id, reconciledAt: new Date() } })
      await tx.paymentTransactions.create({ data: { paymentId: payment.id, type: 'Charge', amount: total, status: 'Verified', verifiedByEmployeeId: employee.id, verifiedAt: new Date(), idempotencyKey: `booking-charge:${created.id}` } })
      await tx.bookingLog.create({ data: { bookingId: created.id, action: 'Created', detail: 'Booking requested', userId: actor.userId } })
      await writeAudit(tx, { userId: actor.userId, action: 'booking.create', entityType: 'Booking', entityId: created.id })
      return created
    }, { isolationLevel: 'Serializable' })
    return NextResponse.json(jsonSafe({ data: booking }), { status: 201 })
  } catch (error) { return apiError(error) }
}
