import {NextResponse} from 'next/server'
import {prisma} from '@/lib/prisma'
import {requireActor,ApiError} from '@/lib/api-security'
import {apiError} from '@/lib/api-response'
import {jsonSafe} from '@/lib/json-safe'
import {randomUUID} from 'crypto'
import {BookingSchema} from '@/lib/validations'
async function customerActor(){const a=await requireActor('customer_self');if(!a.customerId)throw new ApiError(403,'Customer identity required');return a}
export async function GET(){try{const a=await customerActor();const data=await prisma.booking.findMany({where:{customerId:a.customerId!},include:{vehicle:true,Branches_Bookings_pickupBranchIdToBranches:true,Branches_Bookings_returnBranchIdToBranches:true,payment:{include:{PaymentTransactions:true}},DriverAssignments:{include:{Employees_DriverAssignments_driverEmployeeIdToEmployees:true}},CancellationRequests:true,Feedback:true},orderBy:{createdAt:'desc'}});return NextResponse.json(jsonSafe({data}))}catch(e){return apiError(e)}}
export async function POST(req:Request){try{
 const a=await customerActor(),raw=await req.json(),parsed=BookingSchema.safeParse({...raw,driverRequired:raw.driverRequired??raw.rentalMode==='WithDriver',customerId:a.customerId})
 if(!parsed.success)return NextResponse.json({error:'Validation failed',issues:parsed.error.flatten()},{status:400})
 const b=parsed.data,start=new Date(b.startDate),end=new Date(b.endDate),days=Math.ceil((end.getTime()-start.getTime())/86400000)
 const data=await prisma.$transaction(async tx=>{await tx.$queryRaw`EXEC sp_getapplock @Resource=${`Vehicle:${b.vehicleId}`},@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=5000`
  const customer=await tx.customer.findUniqueOrThrow({where:{id:a.customerId!}});if(customer.verificationStatus!=='Verified'||customer.isBlacklisted)throw new ApiError(403,'Verified customer account required')
  const vehicle=await tx.vehicle.findUnique({where:{id:b.vehicleId}});if(!vehicle)throw new ApiError(404,'Vehicle not found')
  const branchCount=await tx.branch.count({where:{id:{in:[b.pickupBranchId,b.returnBranchId]},isActive:true}});if(branchCount!==new Set([b.pickupBranchId,b.returnBranchId]).size)throw new ApiError(400,'Pickup and return branches must be active')
  if(vehicle.fitnessStatus!=='Fit'||['Retired','OutOfService'].includes(vehicle.status))throw new ApiError(409,'Vehicle is not cleared for customer booking')
  if(await tx.booking.findFirst({where:{vehicleId:b.vehicleId,status:{in:['Requested','Approved','DriverPending','ReadyForCheckout','CheckedOut','ReturnPending','Confirmed','Unconfirmed']},startDate:{lt:end},endDate:{gt:start}}}))throw new ApiError(409,'Vehicle unavailable')
  if(await tx.workOrders.findFirst({where:{vehicleId:b.vehicleId,status:{in:['Scheduled','InProgress','AwaitingInspection','Rework']},scheduledStart:{lt:end},scheduledEnd:{gt:start}}}))throw new ApiError(409,'Vehicle unavailable during scheduled maintenance')
  const policies=await tx.policySettings.findMany(),value=(k:string)=>{const v=policies.find(x=>x.key===k)?.decimalValue;if(v==null)throw new ApiError(500,`Missing policy ${k}`);return Number(v)},base=Number((Number(vehicle.dailyRate)*days).toFixed(2)),driver=b.driverRequired?Number((value('driver_surcharge_per_day')*days).toFixed(2)):0,total=base+driver,deposit=Number((base*value('security_deposit_rate')).toFixed(2))
  const booking=await tx.booking.create({data:{bookingCode:`BOK-${randomUUID().slice(0,8).toUpperCase()}`,customerId:a.customerId!,vehicleId:b.vehicleId,startDate:start,endDate:end,totalDays:days,totalAmount:total,securityDeposit:deposit,status:'Requested',rentalMode:b.driverRequired?'WithDriver':'SelfDrive',pickupBranchId:b.pickupBranchId,returnBranchId:b.returnBranchId,notes:b.notes||null,lateFeeRateSnapshot:value('late_fee_rate'),advancePaymentRateSnapshot:value('advance_payment_rate'),depositRateSnapshot:value('security_deposit_rate'),cancellationFreeHoursSnapshot:value('cancellation_free_hours'),lateCancellationRateSnapshot:value('late_cancellation_rate'),driverSurchargePerDaySnapshot:value('driver_surcharge_per_day'),agreedDailyRateSnapshot:Number(vehicle.dailyRate),currencySnapshot:'PKR'}})
  const payment=await tx.payment.create({data:{bookingId:booking.id,amountPaid:0,amountDue:total,refundedAmount:0,paymentMethod:'NotRecorded',status:'Unpaid'}})
  await tx.paymentTransactions.create({data:{paymentId:payment.id,type:'Charge',amount:total,status:'Verified',idempotencyKey:`booking-charge:${booking.id}`}});await tx.bookingLog.create({data:{bookingId:booking.id,action:'CustomerRequested',userId:a.userId}});return booking
 },{isolationLevel:'Serializable'});return NextResponse.json(jsonSafe({data}),{status:201})
}catch(e){return apiError(e)}}
