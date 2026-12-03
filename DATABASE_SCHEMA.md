# CarRentPro Database Schema

## Submission-integrity extension (2026-12-03)

- `Bookings.agreedDailyRateSnapshot DECIMAL(10,2) NULL` preserves the agreed vehicle rate for new rentals; NULL legacy driver-assisted records require reviewed handling for late fees.
- `pickupBranchId` and `returnBranchId` are validated active branch foreign keys on new bookings.
- `usp_ScheduleMaintenance` atomically validates repair-request/vehicle ownership, creates the work order, returns its exact ID and updates the linked request.
- `usp_RecordMaintenanceInspection` rejects negative or decreasing odometer readings. API validation also rejects fractional values.

## Platform and deployment

- Microsoft SQL Server, accessed through Prisma 5.x.
- 30 application tables are represented by `prisma/schema.prisma`.
- `prisma/migrations` is the authoritative deployment history. Custom SQL retains SQL Server features Prisma cannot model fully, including filtered indexes, checks, triggers, views, stored procedures, `rowversion`, and application locks.
- Deploy with `npx prisma migrate deploy`; never reset a database containing retained records.

## Entity groups

| Area | Tables |
|---|---|
| Identity and access | Users, Roles, Permissions, RolePermissions, Employees, Branches |
| Fleet and rental | Vehicles, Customers, Bookings, BookingLogs, Returns, CancellationRequests, Feedback |
| Driver | DriverProfiles, DriverAssignments, DriverUnavailability, Incidents |
| Finance | Payments, PaymentTransactions, Expenses, PolicySettings |
| Maintenance | RepairRequests, WorkOrders, Inspections, MaintenanceRecords, ServiceProviders, Parts, WorkOrderParts |
| Operations | Notifications, AuditLogs |

## Principal relationships

- Role 1—N Users; Role N—M Permissions through RolePermissions.
- Branch 1—N Employees and Vehicles.
- Customer 1—N Bookings; Vehicle 1—N Bookings.
- Booking has at most one payment summary and return, and may have logs, cancellation requests, feedback, incidents, inspections, notifications, and driver assignments.
- Employee may own one DriverProfile; DriverProfile/Employee 1—N DriverAssignments and DriverUnavailability.
- Vehicle 1—N RepairRequests, WorkOrders, Inspections, and MaintenanceRecords.
- WorkOrder N—1 optional ServiceProvider and N—M Parts through WorkOrderParts.
- Payment 1—N immutable PaymentTransactions; refunds and deposit movements link to parent ledger transactions.

## Integrity and scheduling

- Vehicle physical status and date-based availability are separate.
- Booking, driver, and maintenance intervals use half-open overlap checks and SQL Server `sp_getapplock` resources.
- Verified financial transactions and audit records are immutable.
- Refunds are linked transactions; deposits are liabilities and are excluded from revenue.
- Vehicle fitness is changed only through recorded inspections; failed inspections return work orders to rework.
- `Users.roleId` is authoritative; employee role compatibility is trigger-enforced.

## SQL objects

Versioned procedures cover availability, booking creation, dashboard/reporting, returns, payments, cancellation charges, financial posting/reconciliation, driver allocation, maintenance scheduling/inspection, and overdue notifications. The schema also contains two reporting views (`vw_ActiveBookings`, `vw_VehicleFleetSummary`) and six integrity/automation triggers, including double-booking prevention, overdue handling, immutable finance/audit records, and employee/user role synchronization.

For exact columns, types, keys, indexes, checks, and current object definitions, use `prisma/schema.prisma` and the ordered migration SQL files rather than this summary.
