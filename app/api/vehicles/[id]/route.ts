import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { jsonSafe } from '@/lib/json-safe'

export async function GET(
  _: Request,
  { params }: { params: { id: string } }
) {
  const id      = parseInt(params.id)
  const vehicle = await prisma.vehicle.findUnique({
    where:   { id },
    include: {
      branch: true,
      maintenanceRecords: { orderBy: { scheduledDate: 'desc' }, take: 10 },
      bookings: {
        include: { customer: { select: { fullName: true, phone: true } } },
        orderBy: { createdAt: 'desc' },
        take: 10,
      },
      _count: { select: { bookings: true, maintenanceRecords: true } },
    },
  })
  if (!vehicle) return NextResponse.json({ error: 'Vehicle not found' }, { status: 404 })
  return NextResponse.json(jsonSafe({ data: vehicle }))
}

export async function PUT(
  req: Request,
  { params }: { params: { id: string } }
) {
  const id   = parseInt(params.id)
  const body = await req.json()

  const vehicle = await prisma.vehicle.update({
    where: { id },
    data: {
      registrationNumber: body.registrationNumber?.toUpperCase(),
      make:      body.make,
      model:     body.model,
      year:      parseInt(body.year),
      color:     body.color,
      category:  body.category,
      dailyRate: parseFloat(body.dailyRate),
      branchId:  parseInt(body.branchId),
      status:    body.status,
      imageUrl:  body.imageUrl || null,
      notes:     body.notes    || null,
    },
    include: { branch: true },
  })
  return NextResponse.json(jsonSafe({ data: vehicle }))
}

export async function DELETE(
  _: Request,
  { params }: { params: { id: string } }
) {
  const id = parseInt(params.id)
  try {
    await prisma.vehicle.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Cannot delete — vehicle has bookings' }, { status: 400 })
  }
}
