import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatPKR(amount: number | string | null | undefined): string {
  const num = Number(amount || 0)
  return new Intl.NumberFormat('en-PK', {
    style: 'currency',
    currency: 'PKR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num)
}

export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return '—'
  return new Date(date).toLocaleDateString('en-PK', {
    day: '2-digit', month: 'short', year: 'numeric'
  })
}

export function formatDateShort(date: string | Date | null | undefined): string {
  if (!date) return '—'
  return new Date(date).toLocaleDateString('en-PK', { day: '2-digit', month: 'short' })
}

export function formatDateTime(date: string | Date | null | undefined): string {
  if (!date) return '—'
  return new Date(date).toLocaleString('en-PK', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  })
}

export function formatBookingCode(id: number): string {
  return `#BOK-${String(id).padStart(4, '0')}`
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

export function daysBetween(start: Date | string, end: Date | string): number {
  return Math.ceil((new Date(end).getTime() - new Date(start).getTime()) / 86400000)
}

export function isExpired(date: Date | string): boolean {
  return new Date(date) < new Date()
}

export function isExpiringSoon(date: Date | string, days = 30): boolean {
  const target = new Date(date)
  const threshold = new Date()
  threshold.setDate(threshold.getDate() + days)
  return target <= threshold && target >= new Date()
}
