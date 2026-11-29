import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  const roles = await prisma.role.findMany({
    include: {
      _count:      { select: { employees: true } },
      permissions: { include: { permission: true } },
    },
    orderBy: { id: 'asc' },
  })
  return NextResponse.json({ data: roles })
}

export async function POST(req: Request) {
  const body = await req.json()
  if (!body.name) return NextResponse.json({ error: 'Name required' }, { status: 400 })
  const role = await prisma.role.create({
    data: { name: body.name, description: body.description || null },
  })
  return NextResponse.json({ data: role })
}
