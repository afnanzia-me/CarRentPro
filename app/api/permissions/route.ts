import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireActor } from '@/lib/api-security'
import { apiError } from '@/lib/api-response'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
  await requireActor('manage_roles')
  const permissions = await prisma.permission.findMany({ orderBy: { module: 'asc' } })
  return NextResponse.json(permissions)
  } catch (error) { return apiError(error) }
}
