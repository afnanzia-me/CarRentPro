// ─── Enums ────────────────────────────────────────
export type VehicleStatus = 'Available' | 'Rented' | 'Maintenance' | 'OutOfOrder'
export type BookingStatus = 'Confirmed' | 'Unconfirmed' | 'Cancelled' | 'Completed'
export type PaymentStatus = 'Paid' | 'Unpaid' | 'Partial'
export type FuelType = 'Petrol' | 'Diesel' | 'CNG' | 'Electric' | 'Hybrid'
export type Transmission = 'Manual' | 'Automatic'
export type VehicleCategory = 'Sedan' | 'SUV' | 'Hatchback' | 'Van' | 'Truck' | 'Luxury' | 'Coupe'
export type PaymentMethod = 'Cash' | 'BankTransfer' | 'Cheque' | 'EasyPaisa' | 'JazzCash' | 'Card'
export type ExpenseCategory = 'Fuel' | 'Maintenance' | 'Insurance' | 'Salary' | 'Rent' | 'Utilities' | 'Other'
export type MaintenanceType = 'OilChange' | 'TireChange' | 'Brake' | 'ServiceCheckup' | 'Repair' | 'Inspection' | 'Other'
export type FuelLevel = 'Empty' | 'Quarter' | 'Half' | 'ThreeQuarter' | 'Full'

// ─── Core Models ───────────────────────────────────
export interface Branch {
  id: number
  name: string
  city: string
  address?: string
  phone?: string
  isActive: boolean
  createdAt: Date
}

export interface Role {
  id: number
  name: string
  permissions: string[]
  createdAt: Date
}

export interface User {
  id: number
  name: string
  email: string
  role?: Role
  roleId?: number
  branchId?: number
  branch?: Branch
  isActive: boolean
  image?: string
  createdAt: Date
}

export interface Vehicle {
  id: number
  make: string
  model: string
  year: number
  plateNumber: string
  color: string
  fuelType: FuelType
  transmission: Transmission
  category: VehicleCategory
  dailyRate: number
  status: VehicleStatus
  mileage?: number
  seats?: number
  engineCC?: number
  imageUrl?: string
  notes?: string
  branchId?: number
  branch?: Branch
  createdAt: Date
  updatedAt: Date
}

export interface Customer {
  id: number
  name: string
  phone: string
  email?: string
  cnic?: string
  address?: string
  city?: string
  licenseNumber?: string
  emergencyContact?: string
  notes?: string
  createdAt: Date
  updatedAt: Date
  _count?: { bookings: number }
}

export interface Booking {
  id: number
  customerId: number
  customer: Customer
  vehicleId: number
  vehicle: Vehicle
  startDate: Date
  endDate: Date
  returnDate?: Date
  totalDays: number
  dailyRate: number
  totalAmount: number
  securityDeposit: number
  discountAmount: number
  finalAmount: number
  paidAmount: number
  status: BookingStatus
  paymentStatus: PaymentStatus
  pickupLocation?: string
  dropoffLocation?: string
  driverRequired: boolean
  driverId?: number
  driver?: Employee
  branchId?: number
  branch?: Branch
  notes?: string
  createdAt: Date
  updatedAt: Date
  payments?: Payment[]
  returnRecord?: ReturnRecord
}

export interface Payment {
  id: number
  bookingId: number
  booking?: Booking
  amount: number
  method: PaymentMethod
  notes?: string
  receivedAt: Date
  createdById?: number
  createdBy?: User
}

export interface ReturnRecord {
  id: number
  bookingId: number
  booking?: Booking
  returnDate: Date
  returnMileage?: number
  fuelLevel?: FuelLevel
  damageNotes?: string
  damageCharge: number
  notes?: string
  createdAt: Date
}

export interface Employee {
  id: number
  name: string
  phone: string
  email?: string
  cnic?: string
  roleId?: number
  role?: Role
  branchId?: number
  branch?: Branch
  joiningDate?: Date
  salary?: number
  address?: string
  licenseNumber?: string
  isActive: boolean
  isDriver: boolean
  createdAt: Date
}

export interface Expense {
  id: number
  category: ExpenseCategory
  amount: number
  description: string
  vehicleId?: number
  vehicle?: Vehicle
  branchId?: number
  branch?: Branch
  date: Date
  createdById?: number
  createdAt: Date
}

export interface MaintenanceRecord {
  id: number
  vehicleId: number
  vehicle?: Vehicle
  type: MaintenanceType
  description: string
  cost: number
  serviceDate: Date
  nextServiceDate?: Date
  odometer?: number
  vendor?: string
  createdAt: Date
}

// ─── Dashboard & Reports ───────────────────────────
export interface DashboardStats {
  totalVehicles: number
  availableVehicles: number
  rentedVehicles: number
  maintenanceVehicles: number
  activeBookings: number
  todayBookings: number
  overdueBookings: number
  totalCustomers: number
  monthlyRevenue: number
  pendingPayments: number
  totalExpenses: number
  netProfit: number
}

export interface RevenueDataPoint {
  month: string
  revenue: number
  expenses: number
  profit: number
}

export interface FleetStatusData {
  name: string
  value: number
  color: string
}

// ─── API Response types ───────────────────────────
export interface ApiResponse<T> {
  data?: T
  error?: string
  message?: string
  total?: number
  page?: number
  pageSize?: number
}

// ─── Table/Filter params ───────────────────────────
export interface TableParams {
  page?: number
  pageSize?: number
  search?: string
  sortBy?: string
  sortDir?: 'asc' | 'desc'
  status?: string
  branchId?: number
  from?: string
  to?: string
}
