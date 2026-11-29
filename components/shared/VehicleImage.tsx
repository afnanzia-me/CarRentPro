'use client'
import { useEffect, useMemo, useState } from 'react'
import { cn } from '@/lib/utils'
import vehicleImageMap from '@/vehicle-image-map.json'

const VEHICLE_IMAGES: Record<string, string> = vehicleImageMap
const EXACT_IMAGES: Record<string, string> = {}
const MODEL_IMAGES: Record<string, string> = {}
const FALLBACK = '/vehicles/fallback.svg'

const keyPart = (value: unknown) => String(value ?? '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')

export function resolveVehicleImages(vehicle: any): string[] {
  const make = keyPart(vehicle?.make)
  const model = keyPart(vehicle?.model)
  const year = keyPart(vehicle?.year)
  const color = keyPart(vehicle?.color)
  const provided = typeof vehicle?.imagePath === 'string' && vehicle.imagePath.startsWith('/vehicles/')
    ? vehicle.imagePath
    : undefined
  return Array.from(new Set([
    VEHICLE_IMAGES[String(vehicle?.id ?? '')],
    provided,
    EXACT_IMAGES[`${make}-${model}-${year}-${color}`],
    EXACT_IMAGES[`${make}-${model}-${year}`],
    MODEL_IMAGES[`${make}-${model}`],
    FALLBACK,
  ].filter((value): value is string => Boolean(value))))
}

export function VehicleImage({ vehicle, className }: { vehicle: any; className?: string }) {
  const sources = useMemo(() => resolveVehicleImages(vehicle), [vehicle?.id, vehicle?.imagePath, vehicle?.make, vehicle?.model, vehicle?.year, vehicle?.color])
  const [sourceIndex, setSourceIndex] = useState(0)
  useEffect(() => setSourceIndex(0), [sources])
  return <img src={sources[sourceIndex] || FALLBACK} onError={() => setSourceIndex(index => Math.min(index + 1, sources.length - 1))} alt={`${vehicle?.year || ''} ${vehicle?.make || ''} ${vehicle?.model || 'Vehicle'}`} loading="lazy" className={cn('aspect-[16/9] w-full bg-slate-100 object-cover', className)} />
}
