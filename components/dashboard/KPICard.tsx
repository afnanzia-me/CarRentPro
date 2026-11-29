'use client'

import { TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { cn, formatPKR } from '@/lib/utils'

interface KPICardProps {
  title: string
  value: string | number
  icon: React.ElementType
  iconBg: string
  iconColor: string
  change?: number        // percentage vs last month
  prefix?: string
  isCurrency?: boolean
  subtitle?: string
  onClick?: () => void
}

export function KPICard({
  title,
  value,
  icon: Icon,
  iconBg,
  iconColor,
  change,
  prefix,
  isCurrency,
  subtitle,
  onClick,
}: KPICardProps) {
  const displayValue = isCurrency
    ? formatPKR(Number(value))
    : `${prefix ?? ''}${Number(value).toLocaleString()}`

  const TrendIcon = change === undefined ? null : change > 0 ? TrendingUp : change < 0 ? TrendingDown : Minus
  const trendColor = change === undefined ? '' : change > 0 ? 'text-green-600' : change < 0 ? 'text-red-500' : 'text-gray-400'

  return (
    <div
      className={cn('kpi-card', onClick && 'cursor-pointer')}
      onClick={onClick}
    >
      <div className={cn('kpi-icon', iconBg)}>
        <Icon size={22} className={iconColor} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium text-gray-500 truncate">{title}</p>
        <p className="text-xl font-bold text-gray-900 mt-0.5 truncate">{displayValue}</p>
        <div className="flex items-center gap-2 mt-1">
          {subtitle && (
            <span className="text-xs text-gray-400">{subtitle}</span>
          )}
          {TrendIcon && change !== undefined && (
            <span className={cn('flex items-center gap-0.5 text-xs font-medium', trendColor)}>
              <TrendIcon size={12} />
              {Math.abs(change).toFixed(1)}%
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
