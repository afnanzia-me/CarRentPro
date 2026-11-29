import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireActor,ApiError } from '@/lib/api-security'
import { apiError } from '@/lib/api-response'
import { jsonSafe } from '@/lib/json-safe'

export async function GET(){
 try{await requireActor('admin_manage');const data=await prisma.driverProfiles.findMany({include:{Employees:{include:{branch:true,user:true,DriverAssignments_DriverAssignments_driverEmployeeIdToEmployees:{orderBy:{createdAt:'desc'},take:10},DriverUnavailability:{orderBy:{requestedAt:'desc'}}}}}});return NextResponse.json(jsonSafe({data}))}catch(e){return apiError(e)}
}
export async function POST(req:Request){
 try{await requireActor('admin_manage');const b=await req.json();if(!b.employeeId||!b.licenseNumber||!b.licenseExpiry)throw new ApiError(400,'Employee, licence number and expiry are required');const employee=await prisma.employee.findUnique({where:{id:Number(b.employeeId)},include:{user:true}});if(!employee)throw new ApiError(404,'Employee not found');const driver=await prisma.$transaction(async tx=>{const role=await tx.role.findFirstOrThrow({where:{name:'Driver'}});await tx.user.update({where:{id:employee.userId},data:{roleId:role.id}});await tx.employee.update({where:{id:employee.id},data:{employeeType:'Driver'}});return tx.driverProfiles.upsert({where:{employeeId:employee.id},update:{licenseNumber:b.licenseNumber,licenseExpiry:new Date(b.licenseExpiry),availabilityStatus:b.availabilityStatus||'Available'},create:{employeeId:employee.id,licenseNumber:b.licenseNumber,licenseExpiry:new Date(b.licenseExpiry),availabilityStatus:b.availabilityStatus||'Available'}})});return NextResponse.json(jsonSafe({data:driver}),{status:201})}catch(e){return apiError(e)}
}
