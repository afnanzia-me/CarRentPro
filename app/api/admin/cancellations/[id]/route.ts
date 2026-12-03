import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireActor, requireEmployee, ApiError } from '@/lib/api-security'
import { apiError } from '@/lib/api-response'
import { jsonSafe } from '@/lib/json-safe'

const cancellable=['Requested','Approved','DriverPending','ReadyForCheckout','Confirmed','Unconfirmed']
export async function POST(req:Request,{params}:{params:{id:string}}){try{
 const actor=await requireActor('admin_manage'),admin=requireEmployee(actor),body=await req.json(),decision=String(body.decision)
 if(!['Approved','Rejected'].includes(decision))throw new ApiError(400,'Invalid decision')
 const data=await prisma.$transaction(async tx=>{
  const requestId=Number(params.id);await tx.$queryRaw`EXEC sp_getapplock @Resource=${`Cancellation:${requestId}`},@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=5000`
  const initial=await tx.cancellationRequests.findUnique({where:{id:requestId}});if(!initial)throw new ApiError(404,'Cancellation request not found')
  await tx.$queryRaw`EXEC sp_getapplock @Resource=${`Booking:${initial.bookingId}`},@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=5000`
  const request=await tx.cancellationRequests.findUnique({where:{id:requestId},include:{Bookings:{include:{payment:{include:{PaymentTransactions:true}}}}}})
  if(!request||request.status!=='Pending')throw new ApiError(409,'Request is not pending')
  if(decision==='Approved'&&!cancellable.includes(request.Bookings.status))throw new ApiError(409,'Booking can no longer be cancelled')
  const changed=await tx.cancellationRequests.updateMany({where:{id:request.id,status:'Pending'},data:{status:decision,decisionByEmployeeId:admin.id,decisionAt:new Date()}});if(changed.count!==1)throw new ApiError(409,'Cancellation was already decided')
  if(decision==='Approved'){
   const booking=request.Bookings,payment=booking.payment
   const chargeRows=await tx.$queryRawUnsafe<any[]>('EXEC dbo.usp_CalculateCancellationCharge @BookingId=@P1,@AsOf=@P2,@ReviewedLegacyCharge=@P3',booking.id,new Date(),body.reviewedLegacyCharge==null?null:Number(body.reviewedLegacyCharge)),cancellationCharge=Number(chargeRows[0].cancellationCharge)
   if(payment){
    const verified=payment.PaymentTransactions.filter(item=>item.status==='Verified'),sum=(type:string)=>verified.filter(item=>item.type===type).reduce((total,item)=>total+Number(item.amount),0),credit=Math.max(Number(booking.totalAmount)-cancellationCharge,0)
    if(credit>0)await tx.paymentTransactions.create({data:{paymentId:payment.id,type:'Credit',amount:credit,status:'Verified',verifiedByEmployeeId:admin.id,verifiedAt:new Date(),externalReference:`cancellation:${request.id}`,idempotencyKey:`cancellation-credit:${request.id}`}})
    let refundRemaining=Math.max(sum('Payment')-sum('Refund')-cancellationCharge,0)
    for(const parent of verified.filter(item=>item.type==='Payment')){const already=verified.filter(item=>item.type==='Refund'&&item.parentTransactionId===parent.id).reduce((n,item)=>n+Number(item.amount),0),amount=Math.min(refundRemaining,Number(parent.amount)-already);if(amount>0){await tx.paymentTransactions.create({data:{paymentId:payment.id,parentTransactionId:parent.id,type:'Refund',amount,status:'Verified',verifiedByEmployeeId:admin.id,verifiedAt:new Date(),externalReference:`cancellation:${request.id}`,idempotencyKey:`cancellation-refund:${request.id}:${parent.id}`}});refundRemaining-=amount}}
    const depositAvailable=sum('DepositCollection')-sum('DepositDeduction')-sum('DepositRefund');if(depositAvailable>0)await tx.paymentTransactions.create({data:{paymentId:payment.id,type:'DepositRefund',amount:depositAvailable,status:'Verified',verifiedByEmployeeId:admin.id,verifiedAt:new Date(),externalReference:`cancellation:${request.id}`,idempotencyKey:`cancellation-deposit-refund:${request.id}`}})
    await tx.$executeRaw`EXEC dbo.usp_ReconcilePayment @PaymentId=${payment.id}`
   }
   const bookingChanged=await tx.booking.updateMany({where:{id:booking.id,status:{in:cancellable}},data:{status:'Cancelled',cancelledAt:new Date(),cancelledByEmployeeId:admin.id,version:{increment:1}}});if(bookingChanged.count!==1)throw new ApiError(409,'Booking changed during cancellation')
   await tx.driverAssignments.updateMany({where:{bookingId:booking.id,status:{in:['Proposed','Accepted']}},data:{status:'Cancelled',updatedAt:new Date()}})
  }
  await tx.bookingLog.create({data:{bookingId:request.bookingId,action:`Cancellation${decision}`,detail:body.reason||request.reason,userId:actor.userId}})
  return tx.cancellationRequests.findUniqueOrThrow({where:{id:request.id}})
 },{isolationLevel:'Serializable'})
 return NextResponse.json(jsonSafe({data}))
}catch(error){return apiError(error)}}
