import { NextResponse } from 'next/server'
import { checkVehicleAvailability } from '@/lib/sql-procedures'
import { requireActor } from '@/lib/api-security'
import { apiError } from '@/lib/api-response'
import { prisma } from '@/lib/prisma'

export async function GET(req: Request) {
  try {
    await requireActor('view_vehicles')
    const { searchParams } = new URL(req.url)
    const vehicleId = Number(searchParams.get('vehicleId'))
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    if (!startDate || !endDate) {
      return NextResponse.json({ available: false, message: 'Missing parameters' }, { status: 400 })
    }
    const rows = await checkVehicleAvailability(new Date(startDate), new Date(endDate))
    const safe = await prisma.vehicle.findMany({ where:{ id:{ in:rows.map(row=>row.id) }, fitnessStatus:'Fit', status:{ notIn:['Retired','OutOfService'] } }, select:{ id:true } })
    const vehicleIds = safe.map(vehicle=>vehicle.id)
    return NextResponse.json({ available: vehicleId ? vehicleIds.includes(vehicleId) : undefined, vehicleIds })
  } catch (error) { return apiError(error) }
}
