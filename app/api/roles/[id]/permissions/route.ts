import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireActor } from '@/lib/api-security'
import { apiError } from '@/lib/api-response'
import { writeAudit } from '@/lib/audit'

export async function PUT(
  req: Request,
  { params }: { params: { id: string } }
) {
  let actor
  try { actor = await requireActor('manage_roles') } catch (error) { return apiError(error) }
  const roleId = parseInt(params.id)
  const body   = await req.json()
  const permissionNames: string[] = body.permissions || []

  const updated = await prisma.$transaction(async tx => {
    const permissions = await tx.permission.findMany({ where: { name: { in: permissionNames } } })
    if (permissions.length !== new Set(permissionNames).size) throw new Error('Unknown permission requested')
    await tx.rolePermission.deleteMany({ where: { roleId } })
    if (permissions.length) await tx.rolePermission.createMany({ data: permissions.map(p => ({ roleId, permissionId: p.id })) })
    await writeAudit(tx, { userId: actor.userId, action: 'role.permissions.update', entityType: 'Role', entityId: roleId })
    return tx.role.findUnique({ where: { id: roleId }, include: { permissions: { include: { permission: true } } } })
  })

  return NextResponse.json({ data: updated })
}

export async function GET(
  _: Request,
  { params }: { params: { id: string } }
) {
  try { await requireActor('manage_roles') } catch (error) { return apiError(error) }
  const roleId = parseInt(params.id)
  const role   = await prisma.role.findUnique({
    where:   { id: roleId },
    include: { permissions: { include: { permission: true } } },
  })
  if (!role) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ data: role })
}
