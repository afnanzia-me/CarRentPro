import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireActor } from '@/lib/api-security'
import { apiError } from '@/lib/api-response'

export async function GET() {
  try {
    await requireActor('admin_manage')
    const rows = await prisma.$queryRaw<Array<{ databaseName: string }>>`SELECT DB_NAME() databaseName`
    return NextResponse.json({ databaseName: rows[0]?.databaseName })
  } catch (error) {
    return apiError(error)
  }
}
