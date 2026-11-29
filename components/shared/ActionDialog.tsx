'use client'

import { FormEvent } from 'react'

export type DialogField = {
  name: string
  label: string
  type?: 'text' | 'number' | 'url' | 'textarea'
  defaultValue?: string | number
  required?: boolean
  min?: number
  max?: number
  step?: number
}

export function ActionDialog({
  open,
  title,
  description,
  fields = [],
  confirmLabel = 'Confirm',
  tone = 'primary',
  onCancel,
  onSubmit,
}: {
  open: boolean
  title: string
  description?: string
  fields?: DialogField[]
  confirmLabel?: string
  tone?: 'primary' | 'danger'
  onCancel: () => void
  onSubmit: (values: Record<string, string>) => void | Promise<void>
}) {
  if (!open) return null
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = Object.fromEntries(new FormData(event.currentTarget).entries()) as Record<string, string>
    await onSubmit(values)
  }
  return <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-labelledby="action-dialog-title">
    <form onSubmit={submit} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
      <h2 id="action-dialog-title" className="text-lg font-bold text-slate-900">{title}</h2>
      {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      {fields.length > 0 && <div className="mt-5 space-y-4">{fields.map(field => <label key={field.name} className="block text-sm font-medium text-slate-700">{field.label}
        {field.type === 'textarea'
          ? <textarea className="form-input mt-1 min-h-24 w-full" name={field.name} required={field.required} defaultValue={field.defaultValue} />
          : <input className="form-input mt-1 w-full" name={field.name} type={field.type || 'text'} required={field.required} defaultValue={field.defaultValue} min={field.min} max={field.max} step={field.step} />}
      </label>)}</div>}
      <div className="mt-6 flex justify-end gap-3">
        <button type="button" className="btn border border-slate-300 bg-white text-slate-700" onClick={onCancel}>Cancel</button>
        <button className={`btn text-white ${tone === 'danger' ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-600 hover:bg-blue-700'}`}>{confirmLabel}</button>
      </div>
    </form>
  </div>
}
