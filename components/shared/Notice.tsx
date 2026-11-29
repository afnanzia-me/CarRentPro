'use client'

export function Notice({ message, onDismiss }: { message: string; onDismiss?: () => void }) {
  if (!message) return null
  const failed = /failed|error|invalid|unable|denied/i.test(message)
  return <div className={`flex items-start justify-between gap-3 rounded-xl border p-3 text-sm ${failed ? 'border-red-200 bg-red-50 text-red-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`} role="status">
    <span>{message}</span>{onDismiss && <button type="button" onClick={onDismiss} aria-label="Dismiss notification" className="font-bold">×</button>}
  </div>
}
