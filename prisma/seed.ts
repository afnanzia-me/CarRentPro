import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding CarRent Pro...')

  // ── Roles ──────────────────────────────────────────────
  const [managerRole, operatorRole, hodRole] = await Promise.all([
    prisma.role.upsert({ where: { name: 'Manager' },            update: {}, create: { name: 'Manager',            description: 'Full system access' } }),
    prisma.role.upsert({ where: { name: 'Operator' },           update: {}, create: { name: 'Operator',           description: 'Daily operations' } }),
    prisma.role.upsert({ where: { name: 'Head of Department' }, update: {}, create: { name: 'Head of Department', description: 'Department oversight' } }),
    prisma.role.upsert({ where: { name: 'Car Owner' },          update: {}, create: { name: 'Car Owner',          description: 'View own vehicles only' } }),
    prisma.role.upsert({ where: { name: 'General User' },       update: {}, create: { name: 'General User',       description: 'Read-only access' } }),
  ])

  // ── Permissions ────────────────────────────────────────
  const permList = [
    { name: 'view_dashboard',   module: 'Dashboard' },
    { name: 'manage_vehicles',  module: 'Fleet' },
    { name: 'view_vehicles',    module: 'Fleet' },
    { name: 'create_booking',   module: 'Bookings' },
    { name: 'cancel_booking',   module: 'Bookings' },
    { name: 'view_bookings',    module: 'Bookings' },
    { name: 'process_return',   module: 'Returns' },
    { name: 'record_payment',   module: 'Payments' },
    { name: 'view_payments',    module: 'Payments' },
    { name: 'add_customer',     module: 'Customers' },
    { name: 'view_customers',   module: 'Customers' },
    { name: 'manage_employees', module: 'Employees' },
    { name: 'manage_roles',     module: 'Roles' },
    { name: 'view_reports',     module: 'Reports' },
    { name: 'export_data',      module: 'Reports' },
  ]
  for (const p of permList) {
    await prisma.permission.upsert({ where: { name: p.name }, update: {}, create: p })
  }
  // Assign all perms to Manager
  const allPerms = await prisma.permission.findMany()
  for (const perm of allPerms) {
    await prisma.rolePermission.upsert({
      where:  { roleId_permissionId: { roleId: managerRole.id, permissionId: perm.id } },
      update: {}, create: { roleId: managerRole.id, permissionId: perm.id },
    })
  }
  // Operator gets operational perms
  for (const name of ['view_dashboard','view_vehicles','create_booking','view_bookings','process_return','record_payment','view_payments','add_customer','view_customers']) {
    const p = allPerms.find(x => x.name === name)!
    if (!p) continue
    await prisma.rolePermission.upsert({
      where:  { roleId_permissionId: { roleId: operatorRole.id, permissionId: p.id } },
      update: {}, create: { roleId: operatorRole.id, permissionId: p.id },
    })
  }

  // ── Branches ───────────────────────────────────────────
  const branchSeeds = [
    { name: 'Karachi Main',  city: 'Karachi',   address: 'Plot 45, PECHS Block 2, Karachi',  phone: '021-34567890' },
    { name: 'Lahore DHA',    city: 'Lahore',    address: 'House 12, DHA Phase 5, Lahore',     phone: '042-35678901' },
    { name: 'Islamabad F-8', city: 'Islamabad', address: 'Shop 8, F-8 Markaz, Islamabad',     phone: '051-2345678'  },
  ]
  for (const b of branchSeeds) {
    const exists = await prisma.branch.findFirst({ where: { name: b.name } })
    if (!exists) await prisma.branch.create({ data: b })
  }
  const [b1, b2, b3] = await prisma.branch.findMany({ orderBy: { id: 'asc' }, take: 3 })

  // ── Admin User + Employee ──────────────────────────────
  const adminPassword = process.env.SEED_ADMIN_PASSWORD
  const staffPassword = process.env.SEED_STAFF_PASSWORD
  if (!adminPassword || !staffPassword) throw new Error('SEED_ADMIN_PASSWORD and SEED_STAFF_PASSWORD are required')
  const hash = await bcrypt.hash(adminPassword, 10)
  const adminUser = await prisma.user.upsert({
    where:  { username: 'admin' },
    update: {},
    create: { username: 'admin', email: 'admin@carrentpro.pk', password: hash, roleId: managerRole.id },
  })
  const adminEmp = await (async () => {
    const ex = await prisma.employee.findUnique({ where: { userId: adminUser.id } })
    if (ex) return ex
    return prisma.employee.create({
      data: { fullName: 'Admin User', cnic: '42101-1234567-1', phone: '0300-1234567', hireDate: new Date('2023-01-01'), roleId: managerRole.id, branchId: b1.id, userId: adminUser.id },
    })
  })()

  // ── Extra Staff ────────────────────────────────────────
  const staffSeeds = [
    { username: 'sara.ops',   email: 'sara@carrentpro.pk',   name: 'Sara Operator',  cnic: '42201-9876543-2', phone: '0301-9876543', role: operatorRole.id, branch: b1.id },
    { username: 'bilal.mgr',  email: 'bilal@carrentpro.pk',  name: 'Bilal Manager',  cnic: '35202-8765432-3', phone: '0302-8765432', role: managerRole.id,  branch: b2.id },
    { username: 'nadia.ops',  email: 'nadia@carrentpro.pk',  name: 'Nadia Operator', cnic: '61101-7654321-4', phone: '0303-7654321', role: operatorRole.id, branch: b3.id },
    { username: 'kamran.hod', email: 'kamran@carrentpro.pk', name: 'Kamran HoD',     cnic: '35301-6543210-5', phone: '0304-6543210', role: hodRole.id,      branch: b2.id },
  ]
  for (const s of staffSeeds) {
    const pw = await bcrypt.hash(staffPassword, 10)
    const u  = await prisma.user.upsert({ where: { username: s.username }, update: {}, create: { username: s.username, email: s.email, password: pw, roleId: s.role } })
    const ex = await prisma.employee.findUnique({ where: { userId: u.id } })
    if (!ex) await prisma.employee.create({ data: { fullName: s.name, cnic: s.cnic, phone: s.phone, hireDate: new Date('2023-06-01'), roleId: s.role, branchId: s.branch, userId: u.id } })
  }

  // ── Vehicles ───────────────────────────────────────────
  const vehicleSeeds = [
    { reg:'KHI-001', make:'Toyota', model:'Corolla',      year:2022, color:'White',  cat:'Sedan',     rate:4500,  b:b1.id, img:'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=800' },
    { reg:'KHI-002', make:'Honda',  model:'Civic',        year:2023, color:'Silver', cat:'Sedan',     rate:5500,  b:b1.id, img:'https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=800' },
    { reg:'KHI-003', make:'Suzuki', model:'Alto',         year:2023, color:'Red',    cat:'Hatchback', rate:2500,  b:b1.id, img:'https://images.unsplash.com/photo-1549317661-bd32c8ce0729?w=800' },
    { reg:'KHI-004', make:'Toyota', model:'Fortuner',     year:2021, color:'Black',  cat:'SUV',       rate:9000,  b:b1.id, img:'https://images.unsplash.com/photo-1625231338029-5047e4ea5e2f?w=800' },
    { reg:'KHI-005', make:'Honda',  model:'BRV',          year:2022, color:'White',  cat:'SUV',       rate:6500,  b:b1.id, img:'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=800' },
    { reg:'KHI-006', make:'Suzuki', model:'Cultus',       year:2023, color:'Blue',   cat:'Hatchback', rate:2800,  b:b1.id, img:'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=800' },
    { reg:'LHR-001', make:'Toyota', model:'Corolla',      year:2021, color:'Grey',   cat:'Sedan',     rate:4200,  b:b2.id, img:'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=800' },
    { reg:'LHR-002', make:'Kia',    model:'Sportage',     year:2022, color:'Black',  cat:'SUV',       rate:7500,  b:b2.id, img:'https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=800' },
    { reg:'LHR-003', make:'Toyota', model:'Hiace',        year:2020, color:'White',  cat:'Van',       rate:8000,  b:b2.id, img:'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800' },
    { reg:'LHR-004', make:'Suzuki', model:'Wagon R',      year:2022, color:'Silver', cat:'Hatchback', rate:3000,  b:b2.id, img:'https://images.unsplash.com/photo-1549317661-bd32c8ce0729?w=800' },
    { reg:'LHR-005', make:'Honda',  model:'HR-V',         year:2023, color:'Pearl',  cat:'SUV',       rate:7000,  b:b2.id, img:'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=800' },
    { reg:'LHR-006', make:'MG',     model:'HS',           year:2023, color:'Red',    cat:'SUV',       rate:8500,  b:b2.id, img:'https://images.unsplash.com/photo-1625231338029-5047e4ea5e2f?w=800' },
    { reg:'ISB-001', make:'Toyota', model:'Camry',        year:2022, color:'Black',  cat:'Luxury',    rate:12000, b:b3.id, img:'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=800' },
    { reg:'ISB-002', make:'Honda',  model:'Accord',       year:2021, color:'White',  cat:'Luxury',    rate:11000, b:b3.id, img:'https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=800' },
    { reg:'ISB-003', make:'Toyota', model:'Corolla',      year:2023, color:'Silver', cat:'Sedan',     rate:4800,  b:b3.id, img:'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=800' },
    { reg:'ISB-004', make:'Suzuki', model:'Swift',        year:2022, color:'Red',    cat:'Hatchback', rate:2700,  b:b3.id, img:'https://images.unsplash.com/photo-1549317661-bd32c8ce0729?w=800' },
    { reg:'ISB-005', make:'Kia',    model:'Picanto',      year:2023, color:'Yellow', cat:'Hatchback', rate:2400,  b:b3.id, img:'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800' },
    { reg:'ISB-006', make:'Toyota', model:'Land Cruiser', year:2022, color:'Black',  cat:'SUV',       rate:15000, b:b3.id, img:'https://images.unsplash.com/photo-1625231338029-5047e4ea5e2f?w=800' },
  ]
  for (const v of vehicleSeeds) {
    await prisma.vehicle.upsert({
      where:  { registrationNumber: v.reg },
      update: { imageUrl: v.img },
      create: { registrationNumber: v.reg, make: v.make, model: v.model, year: v.year, color: v.color, category: v.cat, dailyRate: v.rate, branchId: v.b, status: 'Available', imageUrl: v.img },
    })
  }

  // ── Customers ──────────────────────────────────────────
  const customerSeeds = [
    { name:'Ahmed Hassan',    cnic:'42101-2345678-1', phone:'0301-2345678', lic:'LIC-KHI-001', exp:new Date('2026-06-15') },
    { name:'Fatima Khan',     cnic:'42201-3456789-2', phone:'0302-3456789', lic:'LIC-KHI-002', exp:new Date('2027-02-20') },
    { name:'Muhammad Ali',    cnic:'35202-4567890-3', phone:'0303-4567890', lic:'LIC-LHR-001', exp:new Date('2027-03-10') },
    { name:'Ayesha Siddiqui', cnic:'35201-5678901-4', phone:'0304-5678901', lic:'LIC-LHR-002', exp:new Date('2026-09-05') },
    { name:'Usman Tariq',     cnic:'61101-6789012-5', phone:'0305-6789012', lic:'LIC-ISB-001', exp:new Date('2026-11-30') },
    { name:'Zara Malik',      cnic:'61201-7890123-6', phone:'0306-7890123', lic:'LIC-ISB-002', exp:new Date('2027-07-22') },
    { name:'Bilal Ahmed',     cnic:'42301-8901234-7', phone:'0307-8901234', lic:'LIC-KHI-003', exp:new Date('2026-04-18') },
    { name:'Sara Iqbal',      cnic:'42401-9012345-8', phone:'0308-9012345', lic:'LIC-KHI-004', exp:new Date('2026-08-12') },
    { name:'Hamza Rashid',    cnic:'35301-0123456-9', phone:'0309-0123456', lic:'LIC-LHR-003', exp:new Date('2027-01-25') },
    { name:'Nadia Butt',      cnic:'35401-1234567-0', phone:'0310-1234567', lic:'LIC-LHR-004', exp:new Date('2026-10-08') },
    { name:'Kamran Shah',     cnic:'61301-2345678-1', phone:'0311-2345678', lic:'LIC-ISB-003', exp:new Date('2026-12-31') },
    { name:'Mariam Farooq',   cnic:'61401-3456789-2', phone:'0312-3456789', lic:'LIC-ISB-004', exp:new Date('2027-05-14') },
    { name:'Tariq Mehmood',   cnic:'42501-4567890-3', phone:'0313-4567890', lic:'LIC-KHI-005', exp:new Date('2025-08-01') },
    { name:'Hina Baig',       cnic:'42601-5678901-4', phone:'0314-5678901', lic:'LIC-KHI-006', exp:new Date('2027-11-20') },
    { name:'Asad Raza',       cnic:'35501-6789012-5', phone:'0315-6789012', lic:'LIC-LHR-005', exp:new Date('2028-01-01') },
  ]
  for (const c of customerSeeds) {
    await prisma.customer.upsert({
      where:  { cnic: c.cnic },
      update: {},
      create: { fullName: c.name, cnic: c.cnic, phone: c.phone, licenseNumber: c.lic, licenseExpiry: c.exp },
    })
  }

  // ── Bookings ───────────────────────────────────────────
  const customers = await prisma.customer.findMany({ orderBy: { id: 'asc' } })
  const vehicles  = await prisma.vehicle.findMany({ orderBy: { id: 'asc' } })

  const ago = (days: number) => { const d = new Date(); d.setDate(d.getDate() + days); return d }

  // [custIdx, vehIdx, startDays, endDays, status, fullyPaid, damageCharge]
  const bookingSeeds: [number,number,number,number,string,boolean,number][] = [
    [0, 0, -60, -55, 'Completed',   true,  0],
    [1, 1, -50, -46, 'Completed',   true,  5000],
    [2, 2, -40, -37, 'Completed',   true,  0],
    [3, 3, -35, -30, 'Completed',   true,  0],
    [4, 4, -28, -25, 'Completed',   true,  0],
    [5, 5, -25, -22, 'Completed',   true,  3000],
    [6, 6, -20, -17, 'Completed',   true,  0],
    [7, 7, -18, -14, 'Completed',   true,  0],
    [8, 8, -14, -11, 'Completed',   true,  0],
    [9, 9, -10, -7,  'Completed',   true,  0],
    [10,10, -5,  3,  'Confirmed',   false, 0],   // active
    [11,11, -2,  5,  'Confirmed',   false, 0],   // active
    [12,12,  1,  4,  'Unconfirmed', false, 0],   // future
    [13,13,  2,  6,  'Unconfirmed', false, 0],   // future
    [14,14,-12, -3,  'Confirmed',   false, 0],   // overdue (end in past, still Confirmed)
  ]

  let codeNum = 1000
  for (const [ci, vi, sd, ed, status, fullyPaid, damage] of bookingSeeds) {
    const cust = customers[ci]
    const veh  = vehicles[vi]
    if (!cust || !veh) continue

    const startDate = ago(sd)
    const endDate   = ago(ed)
    const days      = Math.max(1, Math.round((endDate.getTime() - startDate.getTime()) / 86400000))
    const total     = days * Number(veh.dailyRate)
    const code      = `BK-${++codeNum}`

    const exists = await prisma.booking.findFirst({ where: { bookingCode: code } })
    if (exists) continue

    let booking: any
    try {
      booking = await prisma.booking.create({
        data: {
          bookingCode:     code,
          customerId:      cust.id,
          vehicleId:       veh.id,
          startDate,
          endDate,
          totalDays:       days,
          totalAmount:     total,
          securityDeposit: Math.round(total * 0.2),
          status:          status as any,
          processedById:   adminEmp.id,
        },
      })
    } catch (e: any) {
      console.log(`  ⚠ Skipped booking ${code} (conflict: ${e.message?.slice(0,60)})`)
      continue
    }

    // Payment
    const amountPaid = fullyPaid ? total : Math.round(total * 0.3)
    const payStatus  = fullyPaid ? 'Paid' : (amountPaid > 0 ? 'Partial' : 'Unpaid')
    const payExists  = await prisma.payment.findUnique({ where: { bookingId: booking.id } })
    if (!payExists) {
      await prisma.payment.create({
        data: { bookingId: booking.id, amountPaid, status: payStatus as any, paymentMethod: 'Cash', receivedById: adminEmp.id },
      })
    }

    // Return record for completed bookings
    if (status === 'Completed') {
      const retExists = await prisma.return.findUnique({ where: { bookingId: booking.id } })
      if (!retExists) {
        await prisma.return.create({
          data: {
            bookingId:        booking.id,
            actualReturnDate: endDate,
            fuelLevelOut:     'Full',
            fuelLevelIn:      'Full',
            vehicleCondition: damage > 0 ? 'Damaged' : 'Good',
            damageCharge:     damage,
            lateDays:         0,
            lateFee:          0,
            processedById:    adminEmp.id,
          },
        })
      }
      await prisma.vehicle.update({ where: { id: veh.id }, data: { status: 'Available' } })
    } else if (status === 'Confirmed') {
      await prisma.vehicle.update({ where: { id: veh.id }, data: { status: 'Rented' } })
    }
  }

  // ── Maintenance Records ────────────────────────────────
  const maintVehicles = await prisma.vehicle.findMany({ take: 6, orderBy: { id: 'asc' } })
  const maintSeeds = [
    { vi:0, type:'Oil Change',        status:'Completed',  days:-30, cost:8000  },
    { vi:1, type:'Tyre Rotation',     status:'Completed',  days:-20, cost:5000  },
    { vi:2, type:'Brake Service',     status:'Scheduled',  days:5,   cost:15000 },
    { vi:3, type:'Full Service',      status:'Scheduled',  days:10,  cost:25000 },
    { vi:4, type:'AC Service',        status:'InProgress', days:-2,  cost:12000 },
    { vi:5, type:'Windshield Repair', status:'Completed',  days:-10, cost:6000  },
  ]
  for (const m of maintSeeds) {
    const veh = maintVehicles[m.vi]
    if (!veh) continue
    const exists = await prisma.maintenanceRecord.findFirst({ where: { vehicleId: veh.id, maintenanceType: m.type } })
    if (!exists) {
      await prisma.maintenanceRecord.create({
        data: { vehicleId: veh.id, maintenanceType: m.type, scheduledDate: ago(m.days), status: m.status as any, cost: m.cost },
      })
    }
  }

  // ── Expenses ───────────────────────────────────────────
  const expCount = await prisma.expense.count()
  if (expCount === 0) {
    const expSeeds = [
      { type:'Fuel',        amount:15000, desc:'Fuel top-up — Karachi fleet',          days:-5,  b:b1.id },
      { type:'Maintenance', amount:25000, desc:'Monthly service — 3 vehicles',         days:-10, b:b1.id },
      { type:'Insurance',   amount:85000, desc:'Annual fleet insurance (partial)',     days:-15, b:b1.id },
      { type:'Office',      amount:8500,  desc:'Stationary and printing',              days:-20, b:b2.id },
      { type:'Salary',      amount:150000,desc:'Staff salaries — May',                days:-25, b:b2.id },
      { type:'Fuel',        amount:12000, desc:'Fuel top-up — Lahore fleet',           days:-8,  b:b2.id },
      { type:'Maintenance', amount:18000, desc:'AC service — 2 vehicles',              days:-3,  b:b3.id },
      { type:'Marketing',   amount:22000, desc:'Social media advertising — May',      days:-12, b:b3.id },
      { type:'Utilities',   amount:9500,  desc:'Electricity and internet',             days:-18, b:b3.id },
      { type:'Other',       amount:5000,  desc:'Miscellaneous petty cash',             days:-2,  b:b1.id },
    ]
    for (const e of expSeeds) {
      await prisma.expense.create({
        data: { expenseType: e.type, amount: e.amount, description: e.desc, expenseDate: ago(e.days), branchId: e.b, recordedById: adminEmp.id },
      })
    }
  }

  console.log('✅ Seed complete!')
  console.log('   Seed credentials were read from environment variables.')
}

main().catch(e => { console.error(e); process.exit(1) }).finally(() => prisma.$disconnect())
