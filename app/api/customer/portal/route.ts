import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireActor, ApiError } from '@/lib/api-security'
import { apiError } from '@/lib/api-response'
import { jsonSafe } from '@/lib/json-safe'

const own = async () => {
  const actor = await requireActor('customer_self')
  if (!actor.customerId) throw new ApiError(403, 'Customer identity required')
  return actor
}

export async function GET() {
  try {
    const actor = await own()
    const [customer, bookings, notifications, fleet, branches, policies] = await Promise.all([
      prisma.customer.findUnique({ where: { id: actor.customerId! }, include: { Users: { select: { username:true, email:true, isActive:true } } } }),
      prisma.booking.findMany({ where: { customerId:actor.customerId! }, include: { vehicle:true, Branches_Bookings_pickupBranchIdToBranches:true, Branches_Bookings_returnBranchIdToBranches:true, payment:{ include:{ PaymentTransactions:true } }, DriverAssignments:{ include:{ Employees_DriverAssignments_driverEmployeeIdToEmployees:true } }, CancellationRequests:true, Feedback:true }, orderBy:{ createdAt:'desc' } }),
      prisma.notification.findMany({ where:{ userId:actor.userId }, orderBy:{ createdAt:'desc' }, take:50 }),
      prisma.vehicle.findMany({ where:{ status:{ notIn:['Retired','OutOfService'] } }, include:{ branch:true }, orderBy:{ dailyRate:'asc' } }),
      prisma.branch.findMany({ where:{ isActive:true } }),
      prisma.policySettings.findMany(),
    ])
    const vehicles = fleet.map(vehicle => ({ ...vehicle, bookingEligible: vehicle.fitnessStatus === 'Fit' }))
    return NextResponse.json(jsonSafe({ customer, bookings, notifications, vehicles, branches, policies }))
  } catch (error) { return apiError(error) }
}

export async function PUT(req: Request) {
  try {
    const actor = await own(), body = await req.json()
    const data = await prisma.customer.update({ where:{ id:actor.customerId! }, data:{ fullName:body.fullName||undefined, phone:body.phone||undefined, email:body.email||undefined, address:body.address===undefined?undefined:body.address } })
    return NextResponse.json(jsonSafe({ data }))
  } catch (error) { return apiError(error) }
}
