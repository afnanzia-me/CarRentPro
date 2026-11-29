const fs = require('fs')
const path = require('path')
const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()
const expected = [
  [1,'Toyota','Corolla',2022,'White'],[2,'Honda','Civic',2023,'Silver'],[3,'Suzuki','Alto',2023,'Red'],
  [4,'Toyota','Fortuner',2021,'Black'],[5,'Honda','BRV',2022,'White'],[6,'Suzuki','Cultus',2023,'Blue'],
  [7,'Toyota','Corolla',2021,'Grey'],[8,'Kia','Sportage',2022,'Black'],[9,'Toyota','Hiace',2020,'White'],
  [10,'Suzuki','Wagon R',2022,'Silver'],[11,'Honda','HR-V',2023,'Pearl'],[12,'MG','HS',2023,'Red'],
  [13,'Toyota','Camry',2022,'Black'],[14,'Honda','Accord',2021,'White'],[15,'Toyota','Corolla',2023,'Silver'],
  [16,'Suzuki','Swift',2022,'Red'],[17,'Kia','Picanto',2023,'Yellow'],[18,'Toyota','Land Cruiser',2022,'Black'],
]
async function main() {
  const map = require('../vehicle-image-map.json')
  const vehicles = await prisma.vehicle.findMany({ orderBy: { id: 'asc' }, select: { id:true, make:true, model:true, year:true, color:true } })
  const metadataMatches = JSON.stringify(vehicles.map(v => [v.id,v.make,v.model,v.year,v.color])) === JSON.stringify(expected)
  const assets = expected.map(([id]) => {
    const publicPath = map[id], file = path.join('public', publicPath || '')
    const bytes = publicPath && fs.existsSync(file) ? fs.readFileSync(file) : Buffer.alloc(0)
    return { id, path: publicPath, validWebP: bytes.length > 12 && bytes.toString('ascii',0,4) === 'RIFF' && bytes.toString('ascii',8,12) === 'WEBP' }
  })
  const passed = vehicles.length === 18 && metadataMatches && assets.every(asset => asset.validWebP)
  console.log(JSON.stringify({ passed, databaseVehicles: vehicles.length, mappedAssets: assets.length, validWebP: assets.filter(a => a.validWebP).length }))
  if (!passed) process.exitCode = 1
}
main().catch(error => { console.error(error); process.exitCode = 1 }).finally(() => prisma.$disconnect())
