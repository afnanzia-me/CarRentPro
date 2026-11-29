import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function PUT(
  req: Request,
  { params }: { params: { id: string } }
) {
  const body = await req.json()
  const id   = parseInt(params.id)

  const record = await prisma.maintenanceRecord.update({
    where: { id },
    data: {
      status:        body.status,
      completedDate: body.completedDate ? new Date(body.completedDate) : undefined,
      cost:          body.cost !== undefined ? Number(body.cost) : undefined,
      notes:         body.notes,
    },
  })

  // If completed, vehicle that was under maintenance → Available
  if (body.status === 'Completed') {
    await prisma.vehicle.updateMany({
      where: { id: record.vehicleId, status: 'UnderMaintenance' },
      data:  { status: 'Available' },
    })
  }

  return NextResponse.json({ data: record })
}
