import { prisma } from '@/lib/prisma'

export type AvailableVehicle = { id: number; registrationNumber: string; make: string; model: string; dailyRate: unknown }

export function checkVehicleAvailability(startDate: Date, endDate: Date, category?: string, maxRate?: number) {
  return prisma.$queryRaw<AvailableVehicle[]>`EXEC dbo.usp_CheckVehicleAvailability @StartDate=${startDate}, @EndDate=${endDate}, @Category=${category ?? null}, @MaxRate=${maxRate ?? null}`
}

export function generateOverdueNotifications(asOf = new Date()) {
  return prisma.$executeRaw`EXEC dbo.usp_GenerateOverdueNotifications @AsOf=${asOf}`
}
