import { NextResponse } from 'next/server'
import { checkVehicleAvailability } from '@/lib/sql-procedures'
import { requireActor } from '@/lib/api-security'
import { apiError } from '@/lib/api-response'

export async function GET(req: Request) {
  try {
    await requireActor('view_vehicles')
    const { searchParams } = new URL(req.url)
    const vehicleId = Number(searchParams.get('vehicleId'))
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    if (!vehicleId || !startDate || !endDate) {
      return NextResponse.json({ available: false, message: 'Missing parameters' }, { status: 400 })
    }
    const rows = await checkVehicleAvailability(new Date(startDate), new Date(endDate))
    return NextResponse.json({ available: rows.some(v => v.id === vehicleId) })
  } catch (error) { return apiError(error) }
}
