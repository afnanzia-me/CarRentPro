import { NextResponse } from 'next/server'
import { requireActor } from '@/lib/api-security'
import { apiError } from '@/lib/api-response'
import { generateOverdueNotifications } from '@/lib/sql-procedures'

export async function POST() {
  try {
    await requireActor('admin_manage')
    await generateOverdueNotifications()
    return NextResponse.json({ ok: true })
  } catch (error) { return apiError(error) }
}
