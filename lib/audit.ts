import type { Prisma, PrismaClient } from '@prisma/client'

type Db = PrismaClient | Prisma.TransactionClient
export async function writeAudit(db: Db, input: { userId?: number; action: string; entityType: string; entityId?: string | number; detail?: string; ipAddress?: string }) {
  return db.auditLogs.create({ data: {
    userId: input.userId ?? null,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId == null ? null : String(input.entityId),
    detail: input.detail ?? null,
    ipAddress: input.ipAddress ?? null,
  } })
}
