import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { jsonSafe } from '@/lib/json-safe'

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const booking = await prisma.booking.findUnique({
    where: { id: parseInt(params.id) },
    include: {
      customer: true,
      vehicle: { include: { branch: true } },
      payment: true,
      returnRecord: true,
      processedBy: true
    }
  })
  if (!booking) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(jsonSafe(booking))
}

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const body = await req.json()
  const booking = await prisma.booking.update({
    where: { id: parseInt(params.id) },
    data: { status: body.status, notes: body.notes }
  })
  return NextResponse.json(jsonSafe(booking))
}
