import { NextResponse } from 'next/server'
import { ApiError } from '@/lib/api-security'

export function apiError(error: unknown) {
  if (error instanceof ApiError) return NextResponse.json({ error: error.message, code: error.code }, { status: error.status })
  const message = error instanceof Error ? error.message : ''
  if (/refund|exceed|duplicate|overlap|unavailable|immutable|business rule/i.test(message)) {
    return NextResponse.json({ error: 'Operation violates a business rule', code: 'BUSINESS_RULE_CONFLICT' }, { status: 409 })
  }
  console.error(error)
  return NextResponse.json({ error: 'Internal server error', code: 'INTERNAL_ERROR' }, { status: 500 })
}
