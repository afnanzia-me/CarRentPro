import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { jsonSafe } from '@/lib/json-safe'

export async function GET(
  _: Request,
  { params }: { params: { id: string } }
) {
  const id       = parseInt(params.id)
  const customer = await prisma.customer.findUnique({
    where:   { id },
    include: {
      bookings: {
        include: {
          vehicle: { select: { make: true, model: true, registrationNumber: true } },
          payment: { select: { status: true, amountPaid: true, paymentMethod: true } },
        },
        orderBy: { createdAt: 'desc' },
      },
    },
  })
  if (!customer) return NextResponse.json({ error: 'Customer not found' }, { status: 404 })

  const totalSpent    = customer.bookings.reduce((s, b) => s + Number(b.payment?.amountPaid || 0), 0)
  const totalBookings = customer.bookings.length

  return NextResponse.json(jsonSafe({ data: { ...customer, totalSpent, totalBookings } }))
}

export async function PUT(
  req: Request,
  { params }: { params: { id: string } }
) {
  const id   = parseInt(params.id)
  const body = await req.json()

  const customer = await prisma.customer.update({
    where: { id },
    data: {
      fullName:      body.fullName,
      cnic:          body.cnic,
      phone:         body.phone,
      email:         body.email         || null,
      address:       body.address       || null,
      licenseNumber: body.licenseNumber,
      licenseExpiry: body.licenseExpiry ? new Date(body.licenseExpiry) : undefined,
      notes:         body.notes         || null,
    },
  })
  return NextResponse.json(jsonSafe({ data: customer }))
}

export async function DELETE(
  _: Request,
  { params }: { params: { id: string } }
) {
  const id = parseInt(params.id)
  try {
    await prisma.customer.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Cannot delete — customer has bookings' }, { status: 400 })
  }
}
