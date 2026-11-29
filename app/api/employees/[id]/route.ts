import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireActor } from '@/lib/api-security'
import { apiError } from '@/lib/api-response'
import { jsonSafe } from '@/lib/json-safe'

export async function GET(
  _: Request,
  { params }: { params: { id: string } }
) {
  try {
  await requireActor('manage_employees')
  const id = parseInt(params.id)
  const emp = await prisma.employee.findUnique({
    where: { id },
    include: {
      role:   { include: { permissions: { include: { permission: true } } } },
      branch: true,
      user:   { select: { username: true, email: true, isActive: true } },
    },
  })
  if (!emp) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(jsonSafe({ data: emp }))
  } catch (error) { return apiError(error) }
}

export async function PUT(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
  await requireActor('manage_employees')
  const id   = parseInt(params.id)
  const body = await req.json()

  const emp = await prisma.$transaction(async tx => {
    const current = await tx.employee.findUnique({ where: { id } })
    if (!current) return null
    const roleId = body.roleId ? Number(body.roleId) : undefined
    if (roleId || body.isActive !== undefined) await tx.user.update({ where: { id: current.userId }, data: { roleId, isActive: body.isActive !== undefined ? Boolean(body.isActive) : undefined } })
    return tx.employee.update({
    where: { id },
    data: {
      fullName: body.fullName,
      phone:    body.phone,
      email:    body.email    || null,
      cnic:     body.cnic     || undefined,
      roleId:   body.roleId   ? Number(body.roleId)   : undefined,
      branchId: body.branchId ? Number(body.branchId) : undefined,
      isActive: body.isActive !== undefined ? Boolean(body.isActive) : undefined,
    },
    })
  })
  if (!emp) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  return NextResponse.json(jsonSafe({ data: emp }))
  } catch (error) { return apiError(error) }
}
