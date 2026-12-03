import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireActor, ApiError } from '@/lib/api-security'
import { apiError } from '@/lib/api-response'
import { jsonSafe } from '@/lib/json-safe'

export async function GET(_:Request,{params}:{params:{id:string}}){try{
 const actor=await requireActor(),id=Number(params.id);if(!Number.isInteger(id))throw new ApiError(400,'Invalid booking identifier')
 const booking=await prisma.booking.findFirst({where:{id,...(actor.customerId?{customerId:actor.customerId}:actor.permissions.has('admin_manage')||actor.permissions.has('view_bookings')?{}:{id:-1})},include:{customer:true,vehicle:{include:{branch:true}},Branches_Bookings_pickupBranchIdToBranches:true,Branches_Bookings_returnBranchIdToBranches:true,payment:{include:{PaymentTransactions:true}},returnRecord:true,Inspections:true,DriverAssignments:true,processedBy:true}})
 if(!booking)throw new ApiError(404,'Booking not found')
 return NextResponse.json(jsonSafe(booking))
}catch(error){return apiError(error)}}

export async function PUT(){return NextResponse.json({error:'Use canonical booking action endpoints',code:'CANONICAL_ACTION_REQUIRED'},{status:405,headers:{Allow:'GET'}})}
