import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireActor, requireEmployee, ApiError } from '@/lib/api-security'
import { apiError } from '@/lib/api-response'
import { jsonSafe } from '@/lib/json-safe'

export async function POST(req: Request) {
  try {
    const actor=await requireActor('driver_execute'), employee=requireEmployee(actor), body=await req.json(), action=String(body.action)
    if(actor.role!=='Driver'&&(actor.employee as any).employeeType!=='Driver')throw new ApiError(403,'Driver identity required')
    let data:any
    if(['accept','reject','start','complete'].includes(action)){
      const id=Number(body.assignmentId)
      data=await prisma.$transaction(async tx=>{
        await tx.$queryRaw`EXEC sp_getapplock @Resource=${`DriverAssignment:${id}`},@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=5000`
        const assignment=await tx.driverAssignments.findFirst({where:{id,driverEmployeeId:employee.id},include:{Bookings:true}})
        if(!assignment)throw new ApiError(404,'Assignment not found')
        const transition=async(from:string,update:any)=>{const changed=await tx.driverAssignments.updateMany({where:{id,driverEmployeeId:employee.id,status:from,version:assignment.version},data:{...update,version:{increment:1},updatedAt:new Date()}});if(changed.count!==1)throw new ApiError(409,'Assignment changed; refresh and retry','STALE_ASSIGNMENT');return tx.driverAssignments.findUniqueOrThrow({where:{id}})}
        if(action==='accept'){
          const profile=await tx.driverProfiles.findUnique({where:{employeeId:employee.id}})
          if(assignment.status!=='Proposed'||assignment.Bookings.status!=='DriverPending')throw new ApiError(409,'Current proposed assignment and driver-pending booking required')
          if(!profile||profile.licenseExpiry<assignment.plannedEnd)throw new ApiError(409,'Driving licence must remain valid through trip completion')
          const result=await transition('Proposed',{status:'Accepted',acceptedAt:new Date()})
          const changed=await tx.booking.updateMany({where:{id:assignment.bookingId,status:'DriverPending',version:assignment.Bookings.version},data:{status:'ReadyForCheckout',version:{increment:1}}})
          if(changed.count!==1)throw new ApiError(409,'Booking changed; assignment acceptance was not applied','STALE_BOOKING')
          return result
        }
        if(action==='reject'){
          if(!String(body.reason||'').trim())throw new ApiError(400,'Rejection reason is required')
          if(assignment.status!=='Proposed'||assignment.Bookings.status!=='DriverPending')throw new ApiError(409,'Current proposed assignment and driver-pending booking required')
          return transition('Proposed',{status:'Rejected',rejectionReason:String(body.reason).trim()})
        }
        if(action==='start'){
          const mileage=Number(body.mileage)
          if(!Number.isInteger(mileage)||mileage<0)throw new ApiError(400,'Valid start mileage required')
          if(assignment.status!=='Accepted'||assignment.Bookings.status!=='CheckedOut'||!assignment.Bookings.checkoutAt)throw new ApiError(409,'Accepted assignment and authorized checkout required before trip start')
          return transition('Accepted',{status:'InProgress',actualStart:new Date(),startMileage:mileage})
        }
        const mileage=Number(body.mileage)
        if(!Number.isInteger(mileage)||mileage<(assignment.startMileage??0))throw new ApiError(400,'End mileage cannot be below start mileage')
        if(assignment.status!=='InProgress'||!['CheckedOut','ReturnPending'].includes(assignment.Bookings.status))throw new ApiError(409,'An active checked-out trip is required')
        return transition('InProgress',{status:'Completed',actualEnd:new Date(),endMileage:mileage})
      },{isolationLevel:'Serializable'})
    }else if(action==='leave'){
      const start=new Date(body.startAt),end=new Date(body.endAt);if(!(start<end)||start<new Date())throw new ApiError(400,'A valid future period is required')
      data=await prisma.driverUnavailability.create({data:{driverEmployeeId:employee.id,startAt:start,endAt:end,type:body.type||'Leave',reason:body.reason||null,status:'Requested'}})
    }else if(action==='incident'){
      const assignment=await prisma.driverAssignments.findFirst({where:{id:Number(body.assignmentId),driverEmployeeId:employee.id},include:{Bookings:true}});if(!assignment)throw new ApiError(404,'Assignment not found');if(!body.description)throw new ApiError(400,'Description required')
      data=await prisma.$transaction(async tx=>{const incident=await tx.incidents.create({data:{bookingId:assignment.bookingId,driverAssignmentId:assignment.id,reportedByUserId:actor.userId,type:body.type||'Incident',description:String(body.description),occurredAt:body.occurredAt?new Date(body.occurredAt):new Date(),location:body.location||null,severity:body.severity||'Medium'}});if(body.vehicleFault)await tx.repairRequests.create({data:{vehicleId:assignment.Bookings.vehicleId,bookingId:assignment.bookingId,incidentId:incident.id,reportedByUserId:actor.userId,description:String(body.description),priority:body.severity==='Critical'?'Emergency':'High'}});return incident})
    }else throw new ApiError(400,'Unknown action')
    return NextResponse.json(jsonSafe({data}),{status:201})
  }catch(error){return apiError(error)}
}
