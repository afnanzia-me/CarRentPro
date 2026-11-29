import { NextResponse, type NextRequest } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'
import { requireActor } from '@/lib/api-security'
import { apiError } from '@/lib/api-response'
import { writeAudit } from '@/lib/audit'

export async function GET(req: NextRequest) {
  try { await requireActor('manage_employees') } catch (error) { return apiError(error) }

  const { searchParams } = new URL(req.url)
  const search = searchParams.get('search') ?? ''

  const where: any = {}
  if (search) {
    where.OR = [
      { fullName: { contains: search } },
      { phone:    { contains: search } },
      { cnic:     { contains: search } },
    ]
  }

  const employees = await prisma.employee.findMany({
    where,
    include: { role: true, branch: true, user: { select: { username: true, email: true, isActive: true } } },
    orderBy: { fullName: 'asc' },
  })

  return NextResponse.json({ data: employees, total: employees.length })
}

export async function POST(req: NextRequest) {
  let actor
  try { actor = await requireActor('manage_employees') } catch (error) { return apiError(error) }

  const body = await req.json()
  if (!body.name || !body.phone || !body.roleId || !body.branchId || !body.password) {
    return NextResponse.json({ error: 'Name, phone, role, branch, and initial password are required' }, { status: 400 })
  }

  try {
    if (!actor.permissions.has('manage_roles') && !actor.permissions.has('admin_manage')) {
      return NextResponse.json({ error: 'Role assignment permission required' }, { status: 403 })
    }
    const role = await prisma.role.findUnique({ where: { id: Number(body.roleId) } })
    const branch = await prisma.branch.findUnique({ where: { id: Number(body.branchId) } })
    if (!role || !branch) return NextResponse.json({ error: 'Invalid role or branch' }, { status: 400 })

    // Resolve username
    const rawUsername = body.username?.trim()
    let username: string
    if (rawUsername) {
      // Check uniqueness
      const existing = await prisma.user.findUnique({ where: { username: rawUsername } })
      if (existing) return NextResponse.json({ error: `Username "${rawUsername}" is already taken` }, { status: 400 })
      username = rawUsername
    } else {
      // Auto-generate from name: "Muhammad Ali" → "muhammad.ali_1234567890"
      const base = body.name.toLowerCase().replace(/\s+/g, '.')
      username = `${base}_${Date.now().toString().slice(-6)}`
    }

    // Resolve email
    const userEmail = body.email?.trim() || `${username}@carrentpro.local`

    // Check email uniqueness
    const emailExists = await prisma.user.findUnique({ where: { email: userEmail } })
    if (emailExists) {
      const safeEmail = `${username}@carrentpro.local`
      // use safe email if provided email is taken
    }

    // Resolve password
    const rawPassword = body.password.trim()
    if (rawPassword.length < 8) return NextResponse.json({ error: 'Initial password must be at least 8 characters' }, { status: 400 })
    const hashedPassword = await bcrypt.hash(rawPassword, 10)
    const employee = await prisma.$transaction(async tx => {
      const user = await tx.user.create({ data: {
        username, password: hashedPassword,
        email: body.email?.trim() ? (emailExists ? `${username}@carrentpro.local` : userEmail) : `${username}@carrentpro.local`,
        roleId: role.id,
      } })
      const created = await tx.employee.create({ data: {
        fullName: body.name, phone: body.phone, email: body.email || null,
        cnic: body.cnic || `EMP-${Date.now()}`,
        hireDate: body.joiningDate ? new Date(body.joiningDate) : new Date(),
        roleId: role.id, branchId: branch.id, userId: user.id, isActive: true,
        employeeType: ['Driver','Maintenance'].includes(role.name) ? role.name : 'Admin',
      }, include: { role: true, branch: true } })
      await writeAudit(tx, { userId: actor.userId, action: 'employee.create', entityType: 'Employee', entityId: created.id })
      return created
    })

    return NextResponse.json({
      data: { ...employee, loginUsername: username },
    }, { status: 201 })
  } catch (error: any) {
    return apiError(error)
  }
}
