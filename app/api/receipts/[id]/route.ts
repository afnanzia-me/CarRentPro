import { prisma } from '@/lib/prisma'
import { requireActor, ApiError } from '@/lib/api-security'
import { apiError } from '@/lib/api-response'

const eligible=new Set(['Payment','DepositCollection','Refund','DepositRefund'])
const escapeHtml=(value:unknown)=>String(value??'').replace(/[&<>'"]/g,char=>({ '&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;' }[char]!))

export async function GET(_:Request,{params}:{params:{id:string}}){
 try{
  if(!/^\d+$/.test(params.id))throw new ApiError(400,'Invalid receipt identifier')
  const actor=await requireActor(),transaction=await prisma.paymentTransactions.findUnique({where:{id:BigInt(params.id)},include:{Payments:{include:{booking:{include:{customer:true,vehicle:true}}}}}})
  if(!transaction||transaction.status!=='Verified'||!eligible.has(transaction.type)||!transaction.receiptNumber)throw new ApiError(404,'Eligible verified receipt not found')
  const owner=actor.customerId===transaction.Payments.booking.customerId,staff=actor.permissions.has('admin_manage')||actor.permissions.has('view_payments')
  if(!owner&&!staff)throw new ApiError(403,'Permission denied')
  const booking=transaction.Payments.booking,receipt=escapeHtml(transaction.receiptNumber),html=`<!doctype html><html><head><meta charset="utf-8"><title>Receipt ${receipt}</title><style>body{font-family:Arial;max-width:700px;margin:40px auto;color:#1e293b}h1{color:#2563eb}table{width:100%;border-collapse:collapse}td{padding:10px;border-bottom:1px solid #ddd}</style></head><body><h1>CarRent Pro Receipt</h1><table><tr><td>Receipt</td><td>${receipt}</td></tr><tr><td>Booking</td><td>${escapeHtml(booking.bookingCode)}</td></tr><tr><td>Customer</td><td>${escapeHtml(booking.customer.fullName)}</td></tr><tr><td>Vehicle</td><td>${escapeHtml(booking.vehicle.registrationNumber)}</td></tr><tr><td>Transaction</td><td>${escapeHtml(transaction.type)}</td></tr><tr><td>Amount</td><td>PKR ${escapeHtml(Number(transaction.amount).toFixed(2))}</td></tr><tr><td>Verified</td><td>${escapeHtml(transaction.verifiedAt?.toISOString())}</td></tr></table><script>window.print()</script></body></html>`
  const safeName=String(transaction.receiptNumber).replace(/[^a-zA-Z0-9_-]/g,'_').slice(0,50)
  return new Response(html,{headers:{'content-type':'text/html; charset=utf-8','content-disposition':`inline; filename="receipt-${safeName}.html"`,'x-content-type-options':'nosniff','content-security-policy':"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; frame-ancestors 'self'"}})
 }catch(error){return apiError(error)}
}
