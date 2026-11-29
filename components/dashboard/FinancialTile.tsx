'use client'

import { formatPKR } from '@/lib/utils'
import { cn } from '@/lib/utils'

interface FinancialTileProps {
  label: string
  amount: number
  variant: 'revenue' | 'expense' | 'profit' | 'pending'
  icon?: React.ElementType
}

const variantStyles = {
  revenue: {
    bg: 'bg-gradient-to-br from-blue-500 to-blue-700',
    label: 'text-blue-100',
    value: 'text-white',
    bar: 'bg-blue-400',
  },
  expense: {
    bg: 'bg-gradient-to-br from-red-500 to-red-700',
    label: 'text-red-100',
    value: 'text-white',
    bar: 'bg-red-400',
  },
  profit: {
    bg: 'bg-gradient-to-br from-emerald-500 to-emerald-700',
    label: 'text-emerald-100',
    value: 'text-white',
    bar: 'bg-emerald-400',
  },
  pending: {
    bg: 'bg-gradient-to-br from-amber-500 to-amber-700',
    label: 'text-amber-100',
    value: 'text-white',
    bar: 'bg-amber-400',
  },
}

export function FinancialTile({ label, amount, variant, icon: Icon }: FinancialTileProps) {
  const styles = variantStyles[variant]

  return (
    <div className={cn('rounded-xl p-5 text-white shadow-md', styles.bg)}>
      <p className={cn('text-xs font-medium uppercase tracking-wider', styles.label)}>{label}</p>
      <p className={cn('text-2xl font-bold mt-2', styles.value)}>
        {formatPKR(amount)}
      </p>
      {Icon && (
        <div className="mt-3 flex items-center justify-between">
          <Icon size={20} className="opacity-60" />
          <div className={cn('h-1 flex-1 ml-3 rounded-full opacity-40', styles.bar)} />
        </div>
      )}
    </div>
  )
}
