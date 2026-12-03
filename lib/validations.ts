import { z } from 'zod'

// ─── Vehicle ───────────────────────────────────────
export const VehicleSchema = z.object({
  make: z.string().min(1, 'Make is required'),
  model: z.string().min(1, 'Model is required'),
  year: z.coerce.number().min(2000).max(2030),
  plateNumber: z.string().min(1, 'Plate number is required'),
  color: z.string().min(1, 'Color is required'),
  fuelType: z.enum(['Petrol', 'Diesel', 'CNG', 'Electric', 'Hybrid']),
  transmission: z.enum(['Manual', 'Automatic']),
  category: z.enum(['Sedan', 'SUV', 'Hatchback', 'Van', 'Truck', 'Luxury', 'Coupe']),
  dailyRate: z.coerce.number().min(1, 'Daily rate must be positive'),
  branchId: z.coerce.number().optional(),
  seats: z.coerce.number().min(1).max(50).optional(),
  engineCC: z.coerce.number().optional(),
  mileage: z.coerce.number().min(0).optional(),
  imageUrl: z.string().url().optional().or(z.literal('')),
  notes: z.string().optional(),
})

export type VehicleInput = z.infer<typeof VehicleSchema>

// ─── Customer ──────────────────────────────────────
export const CustomerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  phone: z
    .string()
    .min(10, 'Phone must be at least 10 digits')
    .regex(/^[+\d\s\-()]+$/, 'Invalid phone number'),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  cnic: z
    .string()
    .regex(/^\d{5}-?\d{7}-?\d$/, 'CNIC must be 13 digits (XXXXX-XXXXXXX-X)')
    .optional()
    .or(z.literal('')),
  address: z.string().optional(),
  city: z.string().optional(),
  licenseNumber: z.string().optional(),
  emergencyContact: z.string().optional(),
  notes: z.string().optional(),
})

export type CustomerInput = z.infer<typeof CustomerSchema>

// ─── Booking ───────────────────────────────────────
export const BookingSchema = z.object({
  customerId: z.coerce.number().min(1, 'Customer is required'),
  vehicleId: z.coerce.number().min(1, 'Vehicle is required'),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().min(1, 'End date is required'),
  pickupLocation: z.string().optional(),
  dropoffLocation: z.string().optional(),
  driverRequired: z.boolean().default(false),
  driverId: z.coerce.number().optional(),
  pickupBranchId: z.coerce.number().min(1, 'Pickup branch is required'),
  returnBranchId: z.coerce.number().min(1, 'Return branch is required'),
  securityDeposit: z.coerce.number().min(0).default(0),
  discountAmount: z.coerce.number().min(0).default(0),
  notes: z.string().optional(),
}).refine((data) => new Date(data.endDate) > new Date(data.startDate), {
  message: 'End date must be after start date',
  path: ['endDate'],
})

export type BookingInput = z.infer<typeof BookingSchema>

// ─── Payment ───────────────────────────────────────
export const PaymentSchema = z.object({
  bookingId: z.coerce.number().min(1, 'Booking is required'),
  amount: z.coerce.number().min(1, 'Amount must be positive'),
  method: z.enum(['Cash', 'BankTransfer', 'Cheque', 'EasyPaisa', 'JazzCash', 'Card']),
  notes: z.string().optional(),
  receivedAt: z.string().optional(),
})

export type PaymentInput = z.infer<typeof PaymentSchema>

// ─── Employee ──────────────────────────────────────
export const EmployeeSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  phone: z.string().min(10, 'Phone is required'),
  email: z.string().email().optional().or(z.literal('')),
  cnic: z.string().optional(),
  roleId: z.coerce.number().min(1, 'Role is required'),
  branchId: z.coerce.number().optional(),
  joiningDate: z.string().optional(),
  salary: z.coerce.number().min(0).optional(),
  address: z.string().optional(),
  licenseNumber: z.string().optional(),
})

export type EmployeeInput = z.infer<typeof EmployeeSchema>

// ─── Expense ───────────────────────────────────────
export const ExpenseSchema = z.object({
  category: z.enum(['Fuel', 'Maintenance', 'Insurance', 'Salary', 'Rent', 'Utilities', 'Other']),
  amount: z.coerce.number().min(1, 'Amount must be positive'),
  description: z.string().min(1, 'Description is required'),
  vehicleId: z.coerce.number().optional(),
  branchId: z.coerce.number().optional(),
  date: z.string().min(1, 'Date is required'),
})

export type ExpenseInput = z.infer<typeof ExpenseSchema>

// ─── Return ────────────────────────────────────────
export const ReturnSchema = z.object({
  bookingId: z.coerce.number().min(1, 'Booking is required'),
  returnDate: z.string().min(1, 'Return date is required'),
  returnMileage: z.coerce.number().min(0).optional(),
  fuelLevel: z.enum(['Empty', 'Quarter', 'Half', 'ThreeQuarter', 'Full']).optional(),
  damageNotes: z.string().optional(),
  damageCharge: z.coerce.number().min(0).default(0),
  notes: z.string().optional(),
})

export type ReturnInput = z.infer<typeof ReturnSchema>

// ─── Login ─────────────────────────────────────────
export const LoginSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

export type LoginInput = z.infer<typeof LoginSchema>

// ─── Maintenance ──────────────────────────────────
export const MaintenanceSchema = z.object({
  vehicleId: z.coerce.number().min(1, 'Vehicle is required'),
  type: z.enum(['OilChange', 'TireChange', 'Brake', 'ServiceCheckup', 'Repair', 'Inspection', 'Other']),
  description: z.string().min(1, 'Description is required'),
  cost: z.coerce.number().min(0),
  serviceDate: z.string().min(1, 'Service date is required'),
  nextServiceDate: z.string().optional(),
  odometer: z.coerce.number().min(0).optional(),
  vendor: z.string().optional(),
})

export type MaintenanceInput = z.infer<typeof MaintenanceSchema>
