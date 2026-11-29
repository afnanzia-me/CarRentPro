import { NextResponse, type NextRequest } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const pageSize = Number(searchParams.get('pageSize') ?? 50)

  const expenses = await prisma.expense.findMany({
    orderBy: { expenseDate: 'desc' },
    take: pageSize,
    include: { branch: true, recordedBy: true },
  })

  // Map expenseType → category and expenseDate → date for UI
  const mapped = expenses.map(e => ({
    ...e,
    category: e.expenseType,
    date:     e.expenseDate,
    amount:   e.amount,
  }))

  return NextResponse.json({ data: mapped, total: mapped.length })
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  if (!body.category || !body.amount || !body.description) {
    return NextResponse.json({ error: 'category, amount, and description are required' }, { status: 400 })
  }

  const recordedById = parseInt(String((session.user as any)?.id || '1'))
  // Fall back to first employee if user id doesn't map to employee
  const employee = await prisma.employee.findFirst({
    where: { userId: isNaN(recordedById) ? 1 : recordedById },
  })

  const expense = await prisma.expense.create({
    data: {
      expenseType:  body.category,
      description:  body.description,
      amount:       Number(body.amount),
      expenseDate:  new Date(body.expenseDate || body.date || new Date()),
      branchId:     Number(body.branchId) || 1,
      recordedById: employee?.id || 1,
    },
  })

  return NextResponse.json({ data: expense }, { status: 201 })
}
