import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireActor, requireEmployee, ApiError } from '@/lib/api-security'
import { apiError } from '@/lib/api-response'
import { jsonSafe } from '@/lib/json-safe'

async function maintenanceActor(){const actor=await requireActor('maintenance_execute'),employee=requireEmployee(actor);if(actor.role!=='Maintenance'&&(actor.employee as any).employeeType!=='Maintenance')throw new ApiError(403,'Maintenance identity required');return{actor,employee}}
export async function POST(req:Request){try{
 const{actor,employee}=await maintenanceActor(),body=await req.json(),action=String(body.action);let data:any
 if(action==='provider'){if(!body.name)throw new ApiError(400,'Provider name required');data=await prisma.serviceProviders.create({data:{name:String(body.name),phone:body.phone||null,email:body.email||null,address:body.address||null,referenceNumber:body.referenceNumber||null}})}
 else if(action==='part'){if(!body.sku||!body.name||!body.unit)throw new ApiError(400,'SKU, name and unit required');data=await prisma.parts.create({data:{sku:String(body.sku),name:String(body.name),unit:String(body.unit),currentReferenceCost:body.currentReferenceCost?Number(body.currentReferenceCost):null}})}
 else if(action==='request'){if(!body.vehicleId||!body.description)throw new ApiError(400,'Vehicle and description required');data=await prisma.repairRequests.create({data:{vehicleId:Number(body.vehicleId),reportedByUserId:actor.userId,description:String(body.description),priority:body.priority||'Routine'}})}
 else if(action==='triage'){const status=body.decision==='Rejected'?'Rejected':'Triaged';data=await prisma.repairRequests.update({where:{id:Number(body.requestId)},data:{status,triagedByEmployeeId:employee.id,updatedAt:new Date()}})}
 else if(action==='schedule'){
  const repairRequestId=body.repairRequestId?Number(body.repairRequestId):null,emergency=body.emergency===true||body.emergency==='true',reason=String(body.reason||'').trim()
  if(!body.vehicleId||!body.start||!body.end)throw new ApiError(400,'Vehicle and schedule required')
  if(emergency&&!reason)throw new ApiError(400,'Emergency reason is required')
  if(repairRequestId){const repair=await prisma.repairRequests.findUnique({where:{id:repairRequestId}});if(!repair||!['Open','Triaged'].includes(repair.status))throw new ApiError(409,'Open or triaged repair request required');if(repair.vehicleId!==Number(body.vehicleId))throw new ApiError(409,'Repair request vehicle does not match selected vehicle')}
  const rows=await prisma.$queryRawUnsafe<any[]>('EXEC dbo.usp_ScheduleMaintenance @VehicleId=@P1,@RepairRequestId=@P2,@ProviderId=@P3,@AssignedEmployeeId=@P4,@Start=@P5,@End=@P6,@Emergency=@P7,@Reason=@P8',Number(body.vehicleId),repairRequestId,body.providerId?Number(body.providerId):null,employee.id,new Date(body.start),new Date(body.end),emergency,reason||null)
  data=await prisma.workOrders.findUniqueOrThrow({where:{id:Number(rows[0].id)}})
 }
 else if(action==='work'){
  const id=Number(body.workOrderId)
  data=await prisma.$transaction(async tx=>{await tx.$queryRaw`EXEC sp_getapplock @Resource=${`WorkOrder:${id}`},@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=5000`;const work=await tx.workOrders.findFirst({where:{id,assignedMaintenanceEmployeeId:employee.id}});if(!work)throw new ApiError(404,'Assigned work order not found');const map:any={start:{from:['Scheduled','Rework'],to:'InProgress'},inspect:{from:['InProgress'],to:'AwaitingInspection'},cancel:{from:['Draft','Scheduled'],to:'Cancelled'}},rule=map[body.transition];if(!rule||!rule.from.includes(work.status))throw new ApiError(409,'Invalid work-order transition');const changed=await tx.workOrders.updateMany({where:{id,status:work.status,version:work.version},data:{status:rule.to,diagnosis:body.diagnosis===undefined?undefined:body.diagnosis,laborCost:body.laborCost===undefined?undefined:Number(body.laborCost),actualStart:body.transition==='start'?(work.actualStart||new Date()):undefined,version:{increment:1},updatedAt:new Date()}});if(changed.count!==1)throw new ApiError(409,'Work order changed; refresh and retry','STALE_WORK_ORDER');return tx.workOrders.findUniqueOrThrow({where:{id}})},{isolationLevel:'Serializable'})
 }
 else if(action==='partUsage'){const work=await prisma.workOrders.findFirst({where:{id:Number(body.workOrderId),assignedMaintenanceEmployeeId:employee.id,status:'InProgress'}});if(!work)throw new ApiError(409,'In-progress assigned work order required');const part=await prisma.parts.findUnique({where:{id:Number(body.partId)}});if(!part||Number(body.quantity)<=0)throw new ApiError(400,'Valid part and quantity required');data=await prisma.workOrderParts.upsert({where:{workOrderId_partId:{workOrderId:work.id,partId:part.id}},update:{quantityUsed:Number(body.quantity),unitCostSnapshot:Number(body.unitCost??part.currentReferenceCost??0)},create:{workOrderId:work.id,partId:part.id,quantityUsed:Number(body.quantity),unitCostSnapshot:Number(body.unitCost??part.currentReferenceCost??0)}})}
 else if(action==='inspection'){
  if(!body.vehicleId||!body.inspectionType||!body.result)throw new ApiError(400,'Vehicle, type and result required')
  const odometer=body.odometer===''||body.odometer==null?null:Number(body.odometer);if(odometer!==null&&(!Number.isInteger(odometer)||odometer<0))throw new ApiError(400,'Odometer must be a non-negative whole number')
  const rows=await prisma.$queryRawUnsafe<any[]>('EXEC dbo.usp_RecordMaintenanceInspection @VehicleId=@P1,@BookingId=@P2,@WorkOrderId=@P3,@InspectionType=@P4,@InspectorEmployeeId=@P5,@Odometer=@P6,@FuelLevel=@P7,@Result=@P8,@Notes=@P9',Number(body.vehicleId),body.bookingId?Number(body.bookingId):null,body.workOrderId?Number(body.workOrderId):null,String(body.inspectionType),employee.id,odometer,body.fuelLevel||null,String(body.result),body.notes||null);data=rows[0]
 }else throw new ApiError(400,'Unknown maintenance action')
 return NextResponse.json(jsonSafe({data}),{status:201})
}catch(error){return apiError(error)}}
