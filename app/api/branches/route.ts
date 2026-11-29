import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  const branches = await prisma.branch.findMany({
    where:   { isActive: true },
    include: { _count: { select: { vehicles: true, employees: true } } },
    orderBy: { name: 'asc' },
  })
  return NextResponse.json({ data: branches })
}

export async function POST(req: Request) {
  const body   = await req.json()
  if (!body.name || !body.city) return NextResponse.json({ error: 'Name and city are required' }, { status: 400 })
  const branch = await prisma.branch.create({
    data: { name: body.name, city: body.city, address: body.address || '', phone: body.phone || null },
  })
  return NextResponse.json({ data: branch })
}
