import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { jsonSafe } from '@/lib/json-safe'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const status   = searchParams.get('status')
  const category = searchParams.get('category')
  const branch   = searchParams.get('branch')
  const search   = searchParams.get('search')
  const pageSize = parseInt(searchParams.get('pageSize') || '200')

  const vehicles = await prisma.vehicle.findMany({
    where: {
      ...(status   && status   !== 'All' ? { status }   : {}),
      ...(category && category !== 'All' ? { category } : {}),
      ...(branch   ? { branchId: parseInt(branch) }     : {}),
      ...(search ? {
        OR: [
          { registrationNumber: { contains: search } },
          { make:  { contains: search } },
          { model: { contains: search } },
        ],
      } : {}),
    },
    include: { branch: true, _count: { select: { bookings: true } } },
    orderBy: { createdAt: 'desc' },
    take: pageSize,
  })

  return NextResponse.json(jsonSafe({ data: vehicles, total: vehicles.length }))
}

export async function POST(req: Request) {
  const body = await req.json()
  if (!body.registrationNumber || !body.make || !body.model || !body.year || !body.color || !body.category || !body.dailyRate || !body.branchId) return NextResponse.json({ error: 'Required vehicle fields are missing' }, { status: 400 })
  const vehicle = await prisma.vehicle.create({
    data: {
      registrationNumber: String(body.registrationNumber).toUpperCase(),
      make:     body.make,
      model:    body.model,
      year:     parseInt(body.year),
      color:    body.color,
      category: body.category,
      dailyRate: parseFloat(body.dailyRate),
      branchId:  parseInt(body.branchId),
      status:    body.status || 'Available',
      imageUrl:  body.imageUrl || null,
      notes:     body.notes   || null,
    },
    include: { branch: true },
  })
  return NextResponse.json(jsonSafe({ data: vehicle }))
}
