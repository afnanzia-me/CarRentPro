import { randomUUID } from 'crypto'
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { PaymentSchema } from '@/lib/validations'
import { requireActor, requireEmployee, ApiError } from '@/lib/api-security'
import { apiError } from '@/lib/api-response'
import { writeAudit } from '@/lib/audit'
import { jsonSafe } from '@/lib/json-safe'

export async function GET(req: Request) {
  try {
    await requireActor('view_payments')
    const pageSize = Math.min(200, Math.max(1, Number(new URL(req.url).searchParams.get('pageSize') || 50)))
    const payments = await prisma.payment.findMany({ include: { booking: { include: { customer: true, vehicle: true } }, receivedBy: true, PaymentTransactions: true }, orderBy: { createdAt: 'desc' }, take: pageSize })
    return NextResponse.json(jsonSafe({ data: payments, total: payments.length }))
  } catch (error) { return apiError(error) }
}

export async function POST(req: Request) {
  try {
    const actor = await requireActor('record_payment')
    const employee = requireEmployee(actor)
    const raw = await req.json()
    const parsed = PaymentSchema.safeParse({ ...raw, method: raw.method || raw.paymentMethod })
    if (!parsed.success) return NextResponse.json({ error: 'Validation failed', issues: parsed.error.flatten() }, { status: 400 })
    const input = parsed.data
    const result = await prisma.$transaction(async tx => {
      const payment = await tx.payment.findUnique({ where: { bookingId: input.bookingId }, include: { PaymentTransactions: true } })
      if (!payment) throw new ApiError(404, 'Payment account not found', 'NOT_FOUND')
      const key = String(raw.idempotencyKey || `admin-payment:${randomUUID()}`)
      const duplicate = await tx.paymentTransactions.findUnique({ where: { idempotencyKey: key } })
      if (duplicate) return payment
      await tx.paymentTransactions.create({ data: { paymentId: payment.id, type: 'Payment', amount: input.amount, method: input.method, status: 'Verified', submittedByUserId: actor.userId, verifiedByEmployeeId: employee.id, verifiedAt: new Date(), receiptNumber: `RCP-${randomUUID().slice(0,10).toUpperCase()}`, idempotencyKey: key } })
      await tx.$executeRaw`EXEC dbo.usp_ReconcilePayment @PaymentId=${payment.id}`
      const updated = await tx.payment.update({ where: { id: payment.id }, data: { paymentMethod: input.method, paymentDate: new Date(), receivedById: employee.id }, })
      await tx.bookingLog.create({ data: { bookingId: input.bookingId, action: 'PaymentVerified', detail: `PKR ${input.amount.toFixed(2)} via ${input.method}`, userId: actor.userId } })
      await writeAudit(tx, { userId: actor.userId, action: 'payment.verify', entityType: 'Payment', entityId: payment.id })
      return updated
    }, { isolationLevel: 'Serializable' })
    return NextResponse.json(jsonSafe({ data: result }))
  } catch (error) { return apiError(error) }
}
