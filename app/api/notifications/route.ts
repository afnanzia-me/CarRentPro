import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireActor } from '@/lib/api-security'
import { apiError } from '@/lib/api-response'

export async function GET() {
  try {
    const actor = await requireActor()
    const notifications = await prisma.notification.findMany({ where: { userId: actor.userId }, orderBy: { createdAt: 'desc' }, take: 20 })
    return NextResponse.json({ data: notifications, total: notifications.length })
  } catch (error) { return apiError(error) }
}

export async function PUT() {
  try {
    const actor = await requireActor()
    await prisma.notification.updateMany({ where: { userId: actor.userId }, data: { isRead: true } })
    return NextResponse.json({ success: true })
  } catch (error) { return apiError(error) }
}
