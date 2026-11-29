import { formatPKR, formatDate } from './utils'

export function formatVehicleLabel(make: string, model: string, year: number): string {
  return `${year} ${make} ${model}`
}

export function formatDuration(days: number): string {
  if (days === 1) return '1 day'
  if (days < 7) return `${days} days`
  const weeks = Math.floor(days / 7)
  const rem = days % 7
  if (rem === 0) return `${weeks} week${weeks > 1 ? 's' : ''}`
  return `${weeks}w ${rem}d`
}

export function formatBookingSummary(
  startDate: string | Date,
  endDate: string | Date,
  days: number,
  totalAmount: number
): string {
  return `${formatDate(startDate)} → ${formatDate(endDate)} (${days} days) · ${formatPKR(totalAmount)}`
}

export function formatPhoneNumber(phone: string): string {
  const cleaned = phone.replace(/\D/g, '')
  if (cleaned.startsWith('92') && cleaned.length === 12) {
    return `+92 ${cleaned.slice(2, 5)}-${cleaned.slice(5, 12)}`
  }
  if (cleaned.startsWith('0') && cleaned.length === 11) {
    return `${cleaned.slice(0, 4)}-${cleaned.slice(4)}`
  }
  return phone
}

export function formatCNIC(cnic: string): string {
  const cleaned = cnic.replace(/\D/g, '')
  if (cleaned.length === 13) {
    return `${cleaned.slice(0, 5)}-${cleaned.slice(5, 12)}-${cleaned.slice(12)}`
  }
  return cnic
}

export type GrowthDirection = 'up' | 'down' | 'neutral'

export function getGrowthDirection(current: number, previous: number): GrowthDirection {
  if (current > previous) return 'up'
  if (current < previous) return 'down'
  return 'neutral'
}

export function formatGrowth(current: number, previous: number): string {
  if (previous === 0) return '—'
  const pct = Math.abs(((current - previous) / previous) * 100).toFixed(1)
  return `${pct}%`
}
