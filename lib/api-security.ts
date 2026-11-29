import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export class ApiError extends Error {
  constructor(public status: number, message: string, public code = 'REQUEST_FAILED') { super(message) }
}

export async function requireActor(permission?: string) {
  const session = await getServerSession(authOptions)
  const userId = Number((session?.user as any)?.id)
  if (!userId) throw new ApiError(401, 'Authentication required', 'UNAUTHENTICATED')
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      role: { include: { permissions: { include: { permission: true } } } },
      employee: true,
    },
  })
  if (!user?.isActive) throw new ApiError(401, 'Account is inactive', 'UNAUTHENTICATED')
  const permissions = new Set(user.role.permissions.map(p => p.permission.name))
  if (permission && !permissions.has(permission) && !permissions.has('admin_manage')) {
    throw new ApiError(403, 'Permission denied', 'FORBIDDEN')
  }
  return { userId: user.id, roleId: user.roleId, role: user.role.name, customerId: user.customerId, employee: user.employee, permissions }
}

export function requireEmployee<T extends { employee: { id: number } | null }>(actor: T) {
  if (!actor.employee) throw new ApiError(403, 'An employee account is required', 'EMPLOYEE_REQUIRED')
  return actor.employee
}

export function requireOwnedCustomer(actor: { customerId: number | null }, customerId: number) {
  if (actor.customerId !== customerId) throw new ApiError(403, 'Record access denied', 'FORBIDDEN')
}
