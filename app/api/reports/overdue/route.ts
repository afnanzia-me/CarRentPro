import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { jsonSafe } from '@/lib/json-safe'
import { requireActor } from '@/lib/api-security'
import { apiError } from '@/lib/api-response'

export async function GET() {
  try {
  await requireActor('view_reports')
  const overdues = await prisma.booking.findMany({
    where: {
      endDate: { lt: new Date() },
      status: { in: ['CheckedOut', 'ReturnPending'] }
    },
    include: {
      customer: { select: { fullName: true, phone: true } },
      vehicle:  { select: { make: true, model: true, registrationNumber: true } },
      payment:  { select: { status: true, amountPaid: true } }
    },
    orderBy: { endDate: 'asc' }
  })
  return NextResponse.json(jsonSafe(overdues))
  } catch (error) { return apiError(error) }
}
