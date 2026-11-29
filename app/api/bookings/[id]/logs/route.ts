import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const logs = await prisma.bookingLog.findMany({
    where:   { bookingId: Number(params.id) },
    orderBy: { createdAt: 'asc' },
  })
  return NextResponse.json({ data: logs })
}
