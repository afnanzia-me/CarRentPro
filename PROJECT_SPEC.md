# CarRentPro Four-Module Implementation Specification

Status: implemented four-module baseline; Phase 1 and subsequent verified migrations are deployed. Sections below remain the governing design specification, while dated deployment/test evidence is maintained in `IMPLEMENTATION_PROGRESS.md`.

Submission-integrity correction: new bookings persist pickup/return branches and an immutable agreed daily-rate snapshot. Driver assignment decisions, cancellation, checkout/return, work-order scheduling/transitions and inspections use serialized canonical commands. Return recording is the atomic Admin authorization boundary; completion additionally requires a return record, passed return inspection and zero outstanding rental charges. Legacy driver-assisted bookings without a reliable agreed-rate snapshot require explicit review rather than reconstructing a rate.
Target: existing Next.js 14 + React + TypeScript + Prisma + SQL Server application using `CarRentalDB`.  
UI rule: extend one shared UI layer: dashboard shell, typography/color/spacing tokens, KPI cards, data tables, filter/search bars, forms, dialogs, badges, toasts, pagination, and standard loading-skeleton, empty, error, unauthorized, and offline states. Preserve the existing mobile/tablet/desktop breakpoints and responsive table/form behavior. Role-specific sidebars and landing dashboards compose these shared components; do not fork layouts or create a second design system.

## 1. Boundaries and canonical ownership

Exactly four major modules exist:

- **Customer:** owns the customer's profile, rental requests, cancellation requests, payments submitted by that customer, and feedback.
- **Admin:** owns verification, approval/rejection, driver allocation, checkout/return authorization, financial verification/refunds, master data, staff/branches/permissions, and reporting.
- **Driver:** owns acceptance/rejection and execution evidence for assigned trips, availability, mileage, and incident reporting.
- **Car Maintenance:** maintenance staff own inspections, repair/service execution, parts usage, costs, and vehicle fitness clearance.

Shared entities (`Vehicle`, `Booking`, `Payment`, `User`) remain single canonical records. A role changes permitted actions, not table ownership. Existing employee/fleet/finance screens are Admin submodules; they are not additional major modules.

## 2. Module and page inventory

Routes are illustrative App Router paths. Reuse existing pages where noted.

| Module | Sidebar/pages | Core actions |
|---|---|---|
| Customer | `/customer`; `/customer/vehicles`; `/customer/bookings/new`; `/customer/bookings`; `/customer/bookings/[id]`; `/customer/rentals`; `/customer/payments`; `/customer/feedback`; `/customer/profile` | Register/login, browse/filter vehicles, check availability, request self-drive or driver-assisted rental, view/cancel request, see rental status, submit payment evidence, download receipt, review completed rental, edit profile |
| Admin | Existing `/dashboard`; `/vehicles`; `/customers`; `/bookings`; `/returns`; `/payments`; `/expenses`; `/employees`; `/branches`; `/roles`; `/reports/*`; `/settings`; plus `/customers/verifications`; `/drivers`; `/bookings/[id]/allocation`; `/checkouts`; `/refunds` | Verify customers, approve bookings, allocate driver, authorize checkout/return, verify payments/refunds, manage fleet/master data and staff, report/audit |
| Driver | `/driver`; `/driver/assignments`; `/driver/assignments/[id]`; `/driver/schedule`; `/driver/history`; `/driver/incidents`; `/driver/profile` | Set availability, accept/reject assignment, start/complete trip, record mileage, submit incidents, view schedule/history |
| Maintenance | `/maintenance/dashboard`; existing `/maintenance`; `/maintenance/requests`; `/maintenance/work-orders`; `/maintenance/inspections`; `/maintenance/providers`; `/maintenance/parts`; `/maintenance/vehicles/[id]/history`; `/maintenance/profile` | Triage repair request, schedule service, manage work order/parts/cost, inspect vehicle, clear or reject fitness |

Shared authentication pages redirect by effective role. A `User` is the login identity; a `Customer` is the renter record; an `Employee` is a staff record. Each User links to exactly one person type (`customerId` XOR an Employee's existing `userId`), enforced during registration/service validation. Public registration creates an inactive Customer-role account, verifies unique email/username, hashes the password, rate-limits attempts, and requires Admin identity/licence verification before rental approval. Admin alone provisions Driver and Maintenance employee accounts and assigns roles. Never accept `roleId`, customerId, employeeId, or ownership from public request bodies. Record-level authorization derives the current customer/employee from the authenticated user. Navbar notifications must be user-specific.

## 3. Permission matrix

`V` view, `C` create/request, `U` operational update, `A` approve/verify/allocate, `M` master-data administration. Deny by default; enforce in API/service layer, not only navigation.

| Action/resource | Customer | Admin | Driver | Maintenance |
|---|---:|---:|---:|---:|
| Own profile/session | V/U | V/U | V/U | V/U |
| Customer verification | own status | V/A | — | — |
| Vehicle catalogue/availability | V | V/M | V | V |
| Booking request/history | own C/V | V/A/U | assigned V | relevant V |
| Cancellation | own C | A | assigned V | — |
| Driver allocation | — | A/U | assigned V | — |
| Assignment accept/reject | — | override only | U | — |
| Checkout/return authorization | acknowledge | A | execute assigned | fitness evidence |
| Trip start/complete/mileage | V | override/audit | U | — |
| Payments/receipts | own C/V | A/U | — | — |
| Refunds | own V | A/U | — | — |
| Feedback | own C/V/U | moderate V/U | related V | — |
| Incidents | own booking C/V | V/A | assigned C/U | V/repair C |
| Maintenance requests | C | C/V/A | C | V/A/U |
| Work orders/parts/providers | — | V/A | — | C/U |
| Vehicle fitness clearance | V | V/override with reason | V | A/U |
| Expenses/employees/branches/reports/settings/roles | — | M | — | scoped V |

Map actions to `Permissions` and `RolePermissions`; remove hard-coded client permission lists. Admin override requires reason and audit entry.

## 4. Data model

### 4.1 Retain

Retain data and identifiers in all 15 existing tables: `Users`, `Roles`, `Permissions`, `RolePermissions`, `Branches`, `Customers`, `Vehicles`, `Employees`, `Bookings`, `Returns`, `Payments`, `MaintenanceRecords`, `Expenses`, `Notifications`, `BookingLogs`.

Retain unique keys for username/email, CNIC, vehicle registration, booking code, and current one-to-one booking return. Preserve all foreign keys and existing rows.

### 4.2 Modify non-destructively

All new columns are initially nullable or receive safe defaults; backfill before making required.

| Table | Add/change |
|---|---|
| Users | `customerId int NULL UNIQUE FK Customers`; retain optional Employee link. Add `lastLoginAt datetime2 NULL`. A user represents one login identity, linked to either customer or employee according to role. |
| Customers | `verificationStatus nvarchar(20) DEFAULT 'Pending'`; `verifiedAt datetime2 NULL`; `verifiedByEmployeeId int NULL FK Employees`; `dateOfBirth date NULL`; `licenseImageUrl`, `identityImageUrl` nullable; make `licenseNumber` unique after duplicate audit. |
| Vehicles | constrained **physical** `status`; `currentOdometer int NULL`; `fitnessStatus nvarchar(20) DEFAULT 'PendingInspection'`; `fitnessClearedAt datetime2 NULL`; `fitnessClearedByEmployeeId int NULL FK Employees`. Physical status describes the car now and never represents future reservation availability. |
| Employees | add `employeeType nvarchar(20)` constrained to `Admin`, `Driver`, `Maintenance`; legacy `roleId` is a trigger-enforced compatibility mirror of canonical `Users.roleId` and is never read for authorization. |
| Bookings | `rentalMode nvarchar(20)` (`SelfDrive`,`WithDriver`); `approvalStatus` is represented by canonical `status`; `approvedAt`, `approvedByEmployeeId`; only final `cancelledAt`, `cancelledByEmployeeId` (request reason/time/status live only in `CancellationRequests`); `pickupBranchId`, `returnBranchId` FKs; `checkoutAt`, `checkoutByEmployeeId`; `returnAuthorizedAt`, `returnAuthorizedByEmployeeId`; `resolutionRequiredAt`/`resolutionReason` form the Admin queue for emergency-maintenance and overdue-vehicle conflicts; optimistic concurrency token described in §7. Do not add a second reservation table. |
| Payments | retain as one booking financial summary for compatibility. `amountPaid` is a reconciled cache, not a ledger. Add `amountDue decimal(10,2)`, `refundedAmount decimal(10,2) DEFAULT 0`, and reconciliation timestamp. References, receipts, submitters, verification and refund facts belong only to immutable `PaymentTransactions`. |
| Returns | add `returnStatus`, `approvedAt`, `approvedByEmployeeId`; retain fuel/odometer/damage evidence. |
| MaintenanceRecords | preserve as completed service history: add `workOrderId UNIQUE NULL FK`, `odometer`, `fitnessResult`, `clearedByEmployeeId`, `nextServiceDate`, `nextServiceOdometer`. Existing `cost` is the frozen total-service snapshot for legacy/history. Do not duplicate provider, labor, or parts totals here; they are obtained through WorkOrder. |
| Notifications | add `userId int NOT NULL FK Users` after legacy-row policy; index `(userId,isRead,createdAt)`. |
| BookingLogs | add FK from existing `userId` to `Users`; standardize immutable action codes. |

### 4.3 Necessary new tables

| Table | Essential attributes and keys | Relationships |
|---|---|---|
| DriverProfiles | `employeeId int PK/FK Employees`, `licenseNumber nvarchar(50) UNIQUE`, `licenseExpiry date`, `availabilityStatus` (current operational flag), emergency contact fields | Employee 1:0..1 DriverProfile; odometer never belongs to a driver |
| DriverAssignments | `id int PK IDENTITY`, `bookingId FK`, `driverEmployeeId FK`, `assignedByEmployeeId FK`, plannedStart/plannedEnd, acceptedAt, actualStart/actualEnd, `status`, rejectionReason, start/endMileage, timestamps, optimistic token | Booking 1:M assignments over time; Driver 1:M. At most one current assignment per booking; time overlap validation protects driver schedule |
| DriverUnavailability | `id int PK IDENTITY`, `driverEmployeeId FK`, startAt, endAt, `type` (`Leave`,`Unavailable`), reason, `status` (`Requested`,`Approved`,`Rejected`,`Cancelled`), requestedAt, decidedByEmployeeId FK NULL, decidedAt | Driver 1:M future unavailable periods; only approved periods block allocation |
| CancellationRequests | `id PK`, `bookingId FK`, `requestedByUserId FK`, reason, `status`, decisionByEmployeeId FK NULL, decisionAt, createdAt | Booking 1:M requests; only one pending request via filtered unique index |
| PaymentTransactions | `id PK`, `paymentId FK`, `parentTransactionId NULL FK self`, `type` (`Charge`,`Credit`,`Payment`,`Refund`,`DepositCollection`,`DepositDeduction`,`DepositRefund`), amount, method NULL, externalReference NULL, evidenceUrl NULL, `status`, submittedByUserId FK, verifiedByEmployeeId FK NULL, verifiedAt NULL, createdAt, `receiptNumber UNIQUE NULL`, `idempotencyKey UNIQUE` | Immutable ledger. Refund links to a verified Payment; Credit links to the reversed Charge; deposit deduction links to its DepositCollection. Booking derives through Payment |
| Feedback | `id PK`, `bookingId FK UNIQUE`, optional `driverAssignmentId FK`, vehicleRating, driverRating NULL, comment, moderationStatus, timestamps | Customer and vehicle derive from Booking; only the authenticated booking owner may create one review after completion |
| Incidents | `id PK`, `bookingId FK`, `reportedByUserId FK`, driverAssignmentId FK NULL, type, description, occurredAt, location, severity, status, resolution, timestamps | Vehicle derives from Booking; may create a RepairRequest |
| RepairRequests | `id PK`, `vehicleId FK`, bookingId/incidentId nullable FKs, reportedByUserId FK, description, priority, status, triagedByEmployeeId FK NULL, timestamps | Vehicle 1:M; 0..1 source booking/incident; 0..1 resulting work order |
| WorkOrders | `id PK`, `vehicleId FK`, repairRequestId UNIQUE NULL FK`, providerId NULL FK, assignedMaintenanceEmployeeId FK`, scheduledStart/End, actualStart/End, status, diagnosis, laborCost, fitnessDecision, optimistic token | Vehicle 1:M; request 1:0..1; provider/staff 1:M. If sourced from a repair request, vehicle IDs must match; total is calculated, not stored |
| Inspections | `id PK`, `vehicleId FK`, bookingId NULL FK`, workOrderId NULL FK`, inspectionType, inspectorEmployeeId FK, odometer, fuelLevel, conditionResult, notes, inspectedAt | Vehicle 1:M; checkout/return/service inspections share one table |
| ServiceProviders | `id PK`, name, contact fields, tax/reference number NULL, isActive | Provider 1:M work orders |
| Parts | `id PK`, `sku nvarchar(50) UNIQUE`, name, unit, currentReferenceCost NULL, isActive | Simple parts catalogue only; no stock, purchasing, supplier, or reorder scope |
| WorkOrderParts | `(workOrderId,partId) PK/FKs`, quantityUsed, unitCostSnapshot | WorkOrder M:N Part repair usage; snapshot preserves actual historical cost |
| PolicySettings | `id PK`, `key UNIQUE`, decimalValue/stringValue, description, updatedByEmployeeId FK, timestamps | One persistent Admin-managed source for current policy values |
| AuditLogs | `id bigint PK`, userId FK NULL, action, entityType, entityId, detail, ipAddress, createdAt | Immutable general audit trail for non-booking and security operations |

Do not create separate CustomerBooking, DriverTrip, RentalVehicle, MaintenanceVehicle, receipt, dashboard, or status-history tables. `Booking` is the rental request/contract lifecycle; `DriverAssignment` is the trip execution record; `BookingLogs` is the unified booking audit trail; `PaymentTransactions` produces receipts.

**Final physical domain-table count: 30** (15 retained + 15 new; Prisma's `_prisma_migrations` is infrastructure and excluded). Conditional redundant links are allowed only for standalone records: RepairRequest/Inspection may name a vehicle without a booking/work order; when both source and vehicle are present, a constraint/procedure verifies they identify the same vehicle. Pickup/return branch IDs are booking terms, not copies of the vehicle's current branch.

### 4.4 Cardinality summary

- Customer 1:M Booking; Booking M:1 Vehicle.
- Booking 1:M DriverAssignment, but at most one active accepted assignment.
- Driver(Employee) 1:M DriverAssignment and 1:M DriverUnavailability; allocations overlap neither blocking assignments nor approved unavailable periods.
- Vehicle 1:M Booking, WorkOrder, Inspection, RepairRequest, Incident, MaintenanceRecord.
- Booking 1:0..1 Return; 1:M PaymentTransaction; 1:0..1 Feedback; 1:M CancellationRequest/Incident.
- WorkOrder M:N Part through WorkOrderParts; M:0..1 ServiceProvider.

## 5. Normalization and functional dependencies

Target verified 3NF for new relations; do not claim BCNF until keys and dependencies are tested against the migrated schema and data:

- `userId → username,email,passwordHash,roleId`; role permissions remain M:N, not repeated in Users.
- `employeeId → employee attributes,branchId`; driver-only attributes depend on employeeId and belong in DriverProfiles.
- `bookingId → customerId,vehicleId,dates,mode,status`; customer/vehicle descriptions are joined, never copied.
- `(bookingId,driverEmployeeId,assignment occurrence) → assignment facts`; execution facts do not belong in Booking.
- `paymentTransactionId → paymentId,type,amount,status,parentTransactionId,...`; therefore bookingId is not repeated in PaymentTransactions. `Payments` is a controlled summary/cache and must reconcile exactly.
- `bookingId → customerId,vehicleId`; therefore Feedback and Incident do not repeat those FKs.
- `workOrderId → vehicle,provider,dates,status,laborCost`; `(workOrderId,partId) → quantityUsed,unitCostSnapshot`. Work-order total is derived, not stored.
- `maintenanceRecordId → historical service outcome`; provider and parts are referenced, not embedded strings once migrated.

Intentional controlled snapshots are limited to receipt/reference evidence, part unit cost at use, inspection/assignment/maintenance odometer readings, and legacy `MaintenanceRecords.cost`. `Users.roleId` is the authorization role; `Employees.employeeType` only selects staff workflow/profile and must agree with an allowed role set through service validation. Vehicle odometer is the latest accepted reading; histories remain in assignments, inspections, and maintenance. Avoid comma-separated IDs, repeated driver columns, derived dashboard tables, and redundant FKs.

## 6. Canonical state machines

Statuses are application enums plus SQL `CHECK` constraints. Transitions go through domain services inside transactions; generic PUT must not set arbitrary statuses.

### Booking and cancellation

Booking: `Requested → Approved | Rejected`; `Approved → DriverPending` (assisted) or `ReadyForCheckout` (self-drive); `DriverPending → ReadyForCheckout`; `ReadyForCheckout → CheckedOut → ReturnPending → Completed`. An overdue checked-out rental remains `CheckedOut` with derived `isOverdue=true`; it proceeds through normal recovery/return, not a dead-end status. Before checkout, Admin may transition eligible states to `Cancelled` only from an approved CancellationRequest or documented administrative reason. Rejected/cancelled bookings are terminal; correction creates a new request.

CancellationRequest: `Pending → Approved | Rejected | Withdrawn`. Approval atomically cancels the booking and cancels proposed/accepted assignments. Rejection restores no booking status because the booking never leaves its lifecycle state while the request is pending.

Rules: verified customer, valid licence for self-drive, available/fit vehicle, verified required payment, accepted driver when required, and passed checkout inspection before `CheckedOut`.

### Driver assignment and leave

Assignment: `Proposed → Accepted | Rejected | Cancelled`; rejection/cancellation returns an assisted booking to `DriverPending` for reassignment. `Accepted → InProgress → Completed`; an accepted assignment may be replaced only by atomically cancelling it and creating/revalidating the replacement. `InProgress → Interrupted → Completed` covers incident/recovery; Admin cannot silently cancel in-progress work. Booking trip execution derives from assignment plus Admin checkout/return authorization.

DriverUnavailability: `Requested → Approved | Rejected | Cancelled`. Approval rechecks future accepted/proposed assignments; conflicts must be resolved explicitly before leave approval. Allocation checks both blocking assignments and approved unavailable periods.

### Vehicle physical state and date availability

Physical state: `Available → Rented → InspectionDue → Available`; `InspectionDue → MaintenanceHold` on failed return inspection; `Available/InspectionDue → MaintenanceHold`; `MaintenanceHold → Available` only after completed work and passed fitness inspection; `Available/MaintenanceHold → OutOfService → Retired`. Recovery of an overdue vehicle keeps it `Rented` until physical return or an Admin-recorded loss/out-of-service recovery event.

Date-based availability is a query, not a vehicle status: a vehicle is reservable for `[start,end)` when it is not `Retired/OutOfService`, is expected fit for that interval, and has no overlapping approved/checkout booking or scheduled/in-progress maintenance window. Its current `Rented`, `InspectionDue`, or active-maintenance state blocks checkout now but does **not** automatically block a future non-overlapping reservation. Approval records no `Reserved` physical status; checkout atomically requires current `Available` and `Fit`.

### Financial ledger and exact formulas

Transaction state: `Submitted → Verified | Rejected`. Verification freezes type, amount, method, parent, reference, receipt, and ownership; verified rows are never edited or deleted. Corrections are new linked transactions. A Refund must have a verified Payment parent, and cumulative verified refunds for that parent cannot exceed its amount. Charges have no refund parent; rejected/submitted rows affect no balance.

For one booking, using only `Verified` rows and PKR rounded `ROUND(value,2)` after each line calculation (days are integers; partial overdue days use `CEILING(elapsed/24h)`):  
`baseRental = ROUND(dailyRate × rentalDays,2)`; `driverCharge = ROUND(2000 × rentalDays,2)` when assisted; `depositRequired = ROUND(baseRental × 0.20,2)`; `lateFee = ROUND(dailyRate × 0.50 × lateDays,2)`; late cancellation charge is `ROUND(agreedRentalCharges × 0.10,2)` when cancellation is less than 24 hours before pickup, otherwise zero.  
`charges = Σ Charge.amount - Σ Credit.amount`; a Credit must link to a verified Charge and cumulative credits cannot exceed it. Base rental, driver surcharge, late, damage, and cancellation are separate Charge rows.  
`payments = Σ Payment.amount`  
`refunds = Σ Refund.amount`  
`netPaid = payments - refunds`  
`depositApplied = Σ DepositDeduction.amount` (non-cash settlement of linked eligible damage/late charges)  
`outstanding = max(charges - depositApplied - netPaid, 0)`
`customerCredit = max(netPaid - charges, 0)`  
Deposit liability is separate: `depositCollected = Σ DepositCollection`; `depositDeductions = Σ DepositDeduction`; `depositRefunded = Σ DepositRefund`; `depositLiability = depositCollected - depositDeductions - depositRefunded`, never below zero. A deduction links to a verified eligible damage/late Charge and reduces both liability and outstanding without increasing external receipts. `externalCash = payments + depositCollected - refunds - depositRefunded`; deductions are excluded. Deposit refunds cannot exceed remaining liability. Deposits never enter rental revenue. Checkout requires verified rental payments covering 100% of agreed rental charges plus the full deposit collection. `Payments.amountDue = charges`; `amountPaid = payments`; `refundedAmount = refunds`. Summary status uses the canonical reconciliation procedure. Revenue/cash reports separately show charges, credits, external cash, deposit liability and outstanding—never `totalAmount` as collected revenue.

### Maintenance and inspection

RepairRequest: `Open → Triaged → WorkOrderCreated | Rejected`; then `Closed`. WorkOrder: `Draft → Scheduled → InProgress → AwaitingInspection`; inspection pass gives `Completed`, failure gives `Rework → InProgress`; pre-start orders may be `Cancelled`. Fitness: `PendingInspection → Fit | Unfit`; failed checkout inspection returns booking to `ReadyForCheckout` and blocks checkout; failed return/service inspection puts vehicle in `MaintenanceHold`. Only a later passed fitness inspection releases the hold.

## 7. Transactions and concurrency

Use one SQL transaction/locking protocol shared by booking, driver, and maintenance operations. Core scheduling mutations call stored procedures from thin APIs. Procedures acquire transaction-scoped `sp_getapplock` resources in deterministic order (`Vehicle:{id}`, then `Driver:{id}`), use `SERIALIZABLE` range checks with supporting indexes, revalidate all cross-module intervals, mutate, and commit. A busy/conflicting lock returns `409`; APIs must not repeat the rule independently.

- Booking request may target a currently rented/reserved vehicle for a future non-overlapping interval. Approval locks/revalidates the vehicle and rejects overlap with blocking bookings or maintenance using half-open ranges `[start,end)`.
- Driver allocation/acceptance locks the driver and rejects overlap with `Proposed/Accepted/InProgress/Interrupted` assignments and approved DriverUnavailability. Index `(driverEmployeeId,status,plannedStart,plannedEnd)`.
- Maintenance scheduling locks the vehicle and rejects blocking bookings/work orders; emergency work may be recorded immediately but must explicitly transition affected bookings to an Admin resolution queue—never silently bypass schedule/safety rules.
- Admin override is a named procedure/action with permission, reason, audit log, and the same locks/revalidation. It may resolve conflicts by explicit cancellation/reassignment; it cannot approve overlap, checkout an unfit vehicle, over-refund, or release failed fitness.
- Booking creation, return, payment verification/refund, permission replacement, employee/user creation, work-order completion, parts consumption, and fitness release must each be atomic.
- Use SQL Server `rowversion` on Booking, DriverAssignment, WorkOrder, and Vehicle only where UI concurrent editing warrants it; expose a base64/hex token and return `409` on stale updates.
- Generate booking/receipt codes with identity-backed rows; a SQL sequence is optional only through reviewed custom SQL, never `MAX(id)+1` or counts.
- Idempotency keys are required for payment/refund verification and trip/check-in actions.
- Parts usage records quantity and cost only; inventory concurrency is out of scope.

### Prisma 5.10 / SQL Server implementation boundary

Prisma 5.10 cannot declaratively represent SQL Server filtered indexes, `CHECK` constraints, triggers, application locks, or the required scheduling procedures. `rowversion` is represented as `Unsupported("rowversion")` and handled with raw SQL; SQL sequences require `dbgenerated(...)`/raw SQL and are avoided unless essential. These objects require checked-in custom SQL migration steps. Prisma models retain supported tables/FKs/indexes; operational calls use parameterized `$queryRaw`/`$executeRaw` or stored-procedure wrappers.

Never use `prisma db push` for shared/production databases. Every migration contains the Prisma-generated portion plus an idempotent, reviewed custom SQL section; `_prisma_migrations` remains authoritative. CI applies migrations to a restored test database, then asserts expected procedures, triggers, checks, filtered indexes, and definitions from `sys.*`. Run `prisma migrate diff` against the schema after migration and fail on unexpected drift; document unsupported objects in a manifest so they are not dropped or recreated accidentally.

## 8. SQL objects

### Canonical DBMS service layer

- Views: `vw_ActiveBookings`, `vw_VehicleFleetSummary`.
- Reporting procedures: `usp_GetDashboardSummary`, `usp_GetFinancialKPIs`, `usp_GetMonthlyCollectionReport`, `usp_GetMonthlyRevenue`, `usp_GetOverdueRentals`.
- Operational procedures/triggers: `usp_CheckVehicleAvailability`, `usp_CreateBooking`, `usp_ProcessReturn`, `usp_RecordPayment`, `trg_PreventDoubleBooking`, `trg_OverdueAlert`.

Thin APIs authenticate, authorize, validate request shape, and call stored procedures for core DBMS operations. Procedures are the single canonical implementations for availability/approval, driver allocation, maintenance scheduling, checkout/return, verified payment/refund posting, balance reconciliation, and code generation. APIs must not duplicate SQL formulas or transition rules; shared read-only TypeScript types/constants may mirror allowed statuses but not decide transitions.

### Update

- Availability procedure returns date-based availability independently of current physical status, considers blocking booking/maintenance ranges, projected fitness, half-open ranges, and the shared locks. The trigger remains a last-resort invariant guard, not the primary workflow.
- Booking procedure creates `Requested`, supports rentalMode and future reservations, and uses safe code generation. Approval is a separate locked procedure.
- Add locked `usp_AllocateDriver`, `usp_ScheduleMaintenance`, and `usp_PostFinancialTransaction`; all cross-module scheduling and finance writes flow through these procedures.
- Return procedure must use the single approved late-fee rule, create charge transactions, require inspection/authorization, and avoid directly inflating paid amount.
- Payment procedure must append immutable PaymentTransactions, validate refund parent/cap, verify idempotently, and recompute the exact §6 summary in the same transaction.
- Dashboard/report objects must distinguish submitted versus verified money and filter by branch/role scope.
- Overdue detection is completed: Admin dashboard load invokes the generator immediately and the open dashboard polls its protected endpoint every five minutes. Thus latency is immediate on load, otherwise at most five minutes while an Admin dashboard remains open, and until the next Admin load when none is open. `usp_GenerateOverdueNotifications(@AsOf)` uses transaction locking plus a unique elapsed-24-hour bucket key, so the first reminder is eligible immediately after `endDate` and repeats once per 24 elapsed hours. No SQL Server Agent dependency.
- Extend fleet view with fitness, maintenance hold, next service, and odometer. Add `vw_DriverSchedule` and `vw_MaintenanceQueue` only if they reduce repeated reporting joins.

Maintenance financial integration: completed WorkOrder cost equals `laborCost + Σ(quantityUsed × unitCostSnapshot)`. It is reported as **maintenance cost** directly from completed WorkOrders and is never copied into `Expenses`. `Expenses` remains general operating expenses. Admin totals use `operatingExpenses + maintenanceCosts` once, with separate subtotals. Legacy MaintenanceRecords without a WorkOrder contribute their frozen `cost`; linked records are excluded from that legacy subtotal to prevent double counting.

There must be one canonical implementation per rule: application services orchestrate authorization and call shared domain functions; database procedures/triggers enforce cross-row invariants. Do not maintain divergent formulas in route handlers and SQL.

## 9. Mandatory fixes before feature expansion

1. Enforce RolePermission checks in every API; current middleware authenticates but does not authorize actions.
2. Wrap existing multi-table booking, return, payment, permission, and employee workflows in transactions.
3. Reconcile contradictory late-fee and initial-booking-status rules between APIs and procedures.
4. Replace hard-coded fallback role/branch/employee IDs and unsafe booking-code generation.
5. Apply shared Zod validation; reject invalid dates, negative amounts/mileage, expired licences, and unknown statuses.
6. Fix global notifications by adding user ownership.
7. Add BookingLogs.userId FK and immutable audit events for approvals, allocation, status, payments, refunds, overrides, and fitness decisions.
8. Replace accumulated-only payment handling with transactions while retaining a reconciled summary.
9. Persist or remove maintenance UI fields currently discarded (`vendor`, next-service date).
10. Add supporting indexes and SQL `CHECK` constraints; handle deletes through deactivate/archive policies rather than failed cascades.

## 10. Non-destructive migration strategy

1. Back up and restore-test `CarRentalDB`; inventory duplicates/orphans and current status values.
2. Add nullable columns/new tables/indexes without renaming or dropping existing columns.
3. Seed roles/permissions idempotently; map existing employees to employeeType and existing statuses to canonical values.
4. Backfill payment summaries/transactions, notification recipients, fitness state, and maintenance provider references with auditable migration scripts.
5. Deploy dual-read compatibility where needed; switch services to canonical paths.
6. Validate counts, FK candidates, totals, and status mappings; then add FKs, unique/filtered indexes, and checks.
7. Remove legacy columns/paths only in a later release after rollback window and explicit approval.

## 11. Phased plan and acceptance tests

| Phase | Deliverable | Required acceptance tests |
|---|---|---|
| 0. Safety/foundation | Backup, migration audit, permissions, validation, stored-procedure transactions, audit log, canonical enums | Restore succeeds; existing counts/totals preserved; custom SQL objects survive migration/drift checks; unauthenticated `401`, unauthorized/foreign-record access `403`; forced failure leaves no partial writes |
| 1. Customer | Customer login/sidebar/dashboard, catalogue/date availability, request/history/cancellation, profile | Customer sees only own records; registration cannot self-assign role/identity; unverified/expired licence cannot self-drive; a currently rented vehicle can be reserved for a future non-overlapping range; overlap is rejected; cancellation request alone does not cancel |
| 2. Admin | Verification, approval, allocation, checkout/return, payment/refund verification | Approval rechecks booking and maintenance ranges; only Admin performs owned transitions; verified ledger rows cannot mutate; full/partial/multiple refunds respect parent caps and exact balances; every decision is logged |
| 3. Driver | Profile, leave/unavailability, assignments, schedule, execution, mileage/incidents | Driver sees only assigned work; allocation overlapping an assignment or approved leave is rejected; conflicting leave approval is rejected pending explicit resolution; rejection/cancellation returns booking to allocation; reassignment is atomic; end mileage ≥ start |
| 4. Maintenance | Requests, work orders, inspections, providers, catalogue/parts usage, cost/history, fitness | Work-order overlap blocks the conflicting date range without blocking unrelated future dates; failed inspection keeps/places vehicle on hold and checkout fails; rework then passed inspection releases hold; costs equal labor + usage snapshots and appear once in Admin totals |
| 5. Integration/reporting | Role dashboards, notifications, updated SQL/reporting, responsive QA | End-to-end assisted/self-drive/overdue-recovery scenarios pass; simultaneous booking, driver, and maintenance mutations serialize correctly; application-triggered overdue generation is idempotent; verified-money reports reconcile; shared UI states and breakpoints pass |

### Mandatory cross-module scenarios

1. **Self-drive:** verified customer requests a date-available vehicle (including a currently rented car whose existing rental ends first) → Admin approves/payment verifies → current physical/fitness checkout checks pass → return inspection passes → Admin completes → vehicle available → feedback allowed.
2. **Driver-assisted:** customer requests → Admin approves and proposes non-overlapping driver → driver accepts/starts/completes → Admin authorizes return → payment/receipt and feedback complete.
3. **Maintenance conflict/failure:** scheduled work makes the vehicle unavailable only for its interval; emergency repair explicitly queues affected bookings; failed checkout/return/service inspection blocks use until rework and a pass.
4. **Driver leave/recovery:** approved leave blocks allocation; assignment rejection/reassignment and interrupted-trip recovery preserve one current driver and complete audit history.
5. **Finance:** charges, multiple payments, partial refund, full refund and rejected evidence reconcile to exact charges/payments/refunds/netPaid/outstanding/credit; the same verified transaction cannot be refunded beyond its amount; maintenance expense is counted once.
6. **Concurrency:** simultaneous overlapping booking approval, driver allocation/leave approval, and maintenance scheduling serialize through shared locks; exactly one conflicting operation succeeds. Overrides cannot bypass overlap, fitness, or refund caps.
7. **Failure recovery:** injected failures during approval, allocation, checkout, return, refund, parts usage recording, and fitness clearance roll back all state changes.

## Definition of done

The four role-specific dashboards are responsive and visually consistent with the existing application; APIs enforce the matrix; migrations preserve existing data; all state changes follow the canonical transitions; vehicle, driver, and maintenance overlaps are prevented at service and database levels; financial summaries reconcile to immutable transactions; and the acceptance suite passes against a restored SQL Server test copy before production migration.

### Implementation boundary after Phase 1

Completed: schema foundation, canonical User-role authorization, Admin compatibility APIs, immutable ledger/reconciliation procedures, booking locks, policy snapshots, overdue generation/polling, and Admin-resolution flags. Planned for later phases: Customer/Driver/Maintenance dashboards and workflow endpoints, booking approval UI/API, cancellation request UI/API, refund/deposit UI endpoints, and full maintenance execution UI. A planned item is not represented as working merely because its table or procedure exists.

**Deployment status (2026-11-28):** Phase 1 remains deployed to active `CarRentalDB`. The accelerated Admin command layer and screens for verification, lifecycle actions, drivers, finance/deposits/refunds, policies, audit, and resolution queues are implemented. The legacy Manager permission migration is deployed after verified backup. Customer, Driver, and Maintenance role workflow UIs and the remaining Admin evidence/receipt/cancellation presentation work remain planned and must not be represented as complete.

## Approved configurable policies

`PolicySettings` stores the Admin-managed current values: 50% daily-rate late fee per started overdue day; 100% agreed rental charges before checkout; refundable deposit of 20% of base vehicle rental; free cancellation at least 24 hours before pickup, otherwise 10% of agreed rental charges before checkout; PKR 2,000 driver surcharge per rental day; overdue notification immediately and each 24 hours; one current driver per booking with historical replacement; currency PKR. Approval copies all applicable values into nullable booking snapshot columns. Existing legacy bookings retain NULL snapshots because their historical policy is unknown and continue using preserved historical totals. Future policy changes never rewrite snapshots.
