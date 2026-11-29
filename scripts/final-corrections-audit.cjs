const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()
async function main() {
  const [database, vehicles, policies] = await Promise.all([
    prisma.$queryRaw`SELECT DB_NAME() databaseName`,
    prisma.vehicle.findMany({ select:{ id:true, registrationNumber:true, make:true, model:true, year:true, color:true, status:true, fitnessStatus:true }, orderBy:{ id:'asc' } }),
    prisma.policySettings.findMany({ where:{ key:{ in:['driver_surcharge_per_day','security_deposit_rate','advance_payment_rate'] } }, select:{ key:true, decimalValue:true } }),
  ])
  const counts = vehicles.reduce((result, vehicle) => {
    result.physical[vehicle.status]=(result.physical[vehicle.status]||0)+1
    result.fitness[vehicle.fitnessStatus]=(result.fitness[vehicle.fitnessStatus]||0)+1
    if (!['Retired','OutOfService'].includes(vehicle.status)) result.catalogue++
    if (!['Retired','OutOfService'].includes(vehicle.status) && vehicle.fitnessStatus==='Fit') result.eligible++
    return result
  }, { physical:{}, fitness:{}, catalogue:0, eligible:0 })
  const policyKeys = new Set(policies.map(policy=>policy.key))
  const passed = database[0].databaseName==='CarRentalDB' && vehicles.length===18 && policies.length===3 && ['driver_surcharge_per_day','security_deposit_rate','advance_payment_rate'].every(key=>policyKeys.has(key))
  console.log(JSON.stringify({ passed, database:database[0].databaseName, total:vehicles.length, ...counts, vehicles }))
  if (!passed) process.exitCode=1
}
main().catch(error=>{console.error(error);process.exitCode=1}).finally(()=>prisma.$disconnect())
