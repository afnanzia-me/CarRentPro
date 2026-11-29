import { NextResponse, type NextRequest } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { jsonSafe } from '@/lib/json-safe'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const pageSize = Number(searchParams.get('pageSize') ?? 50)

  const records = await prisma.maintenanceRecord.findMany({
    include: { vehicle: { include: { branch: true } } },
    orderBy: { scheduledDate: 'desc' },
    take: pageSize,
  })

  // Map DB fields to UI-expected fields
  const mapped = records.map(r => ({
    id:              r.id,
    vehicleId:       r.vehicleId,
    type:            r.maintenanceType,
    description:     r.notes || '',
    cost:            r.cost,
    serviceDate:     r.scheduledDate,
    nextServiceDate: r.completedDate,
    status:          r.status,
    vendor:          null,
    vehicle:         r.vehicle,
  }))

  return NextResponse.json(jsonSafe({ data: mapped, total: mapped.length }))
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  if (!body.vehicleId || !body.serviceDate) return NextResponse.json({ error: 'Vehicle and service date are required' }, { status: 400 })

  const record = await prisma.maintenanceRecord.create({
    data: {
      vehicleId:       Number(body.vehicleId),
      maintenanceType: body.type || 'Other',
      notes:           body.description || null,
      cost:            Number(body.cost || 0),
      scheduledDate:   new Date(body.serviceDate || new Date()),
      completedDate:   body.nextServiceDate ? new Date(body.nextServiceDate) : null,
      status:          'Scheduled',
    },
    include: { vehicle: true },
  })

  if (body.markUnderMaintenance) {
    await prisma.vehicle.update({
      where: { id: Number(body.vehicleId) },
      data:  { status: 'UnderMaintenance' },
    })
  }

  return NextResponse.json(jsonSafe({ data: record }), { status: 201 })
}
