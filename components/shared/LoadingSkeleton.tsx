'use client'

import { cn } from '@/lib/utils'

interface LoadingSkeletonProps {
  rows?: number
  className?: string
  type?: 'table' | 'card' | 'kpi' | 'text'
}

function SkeletonBox({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <div
      className={cn(
        'bg-gray-200 rounded animate-pulse',
        className
      )}
      style={style}
    />
  )
}

export function LoadingSkeleton({ rows = 5, className, type = 'table' }: LoadingSkeletonProps) {
  if (type === 'kpi') {
    return (
      <div className={cn('grid grid-cols-2 lg:grid-cols-4 gap-4', className)}>
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="kpi-card">
            <SkeletonBox className="w-12 h-12 rounded-lg" />
            <div className="flex-1 space-y-2">
              <SkeletonBox className="h-4 w-20" />
              <SkeletonBox className="h-7 w-28" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (type === 'card') {
    return (
      <div className={cn('grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4', className)}>
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="card space-y-3">
            <div className="flex items-center gap-3">
              <SkeletonBox className="w-12 h-12 rounded-lg" />
              <div className="flex-1 space-y-2">
                <SkeletonBox className="h-4 w-32" />
                <SkeletonBox className="h-3 w-24" />
              </div>
            </div>
            <SkeletonBox className="h-3 w-full" />
            <SkeletonBox className="h-3 w-4/5" />
            <div className="flex gap-2 pt-1">
              <SkeletonBox className="h-6 w-16 rounded-full" />
              <SkeletonBox className="h-6 w-20 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (type === 'text') {
    return (
      <div className={cn('space-y-2', className)}>
        {Array.from({ length: rows }).map((_, i) => (
          <SkeletonBox key={i} className="h-4 w-full" />
        ))}
      </div>
    )
  }

  // Table skeleton (default)
  return (
    <div className={cn('card p-0 overflow-hidden', className)}>
      {/* Header */}
      <div className="flex gap-4 p-4 border-b border-gray-100">
        {[40, 25, 20, 15].map((w, i) => (
          <SkeletonBox key={i} className="h-4" style={{ width: `${w}%` }} />
        ))}
      </div>
      {/* Rows */}
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-4 p-4 border-b border-gray-50 last:border-0">
          <SkeletonBox className="h-4 w-[38%]" />
          <SkeletonBox className="h-4 w-[23%]" />
          <SkeletonBox className="h-4 w-[19%]" />
          <SkeletonBox className="h-6 w-[14%] rounded-full" />
        </div>
      ))}
    </div>
  )
}
