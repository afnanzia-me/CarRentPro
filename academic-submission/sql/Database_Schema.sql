/*
  CarRentPro complete 30-table schema.
  Safe on the existing CarRentalDB: if the schema already exists, this file prints
  a message and exits without changing records. Run on an empty CarRentalDB to create it.
*/
USE [CarRentalDB];
GO
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF OBJECT_ID(N'dbo.Users', N'U') IS NOT NULL
BEGIN
    PRINT 'CarRentPro schema already exists; no DDL was executed.';
    RETURN;
END;

BEGIN TRY

BEGIN TRAN;

-- CreateTable
CREATE TABLE [dbo].[Users] (
    [id] INT NOT NULL IDENTITY(1,1),
    [username] NVARCHAR(1000) NOT NULL,
    [email] NVARCHAR(1000) NOT NULL,
    [password] NVARCHAR(1000) NOT NULL,
    [isActive] BIT NOT NULL CONSTRAINT [Users_isActive_df] DEFAULT 1,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Users_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    [roleId] INT NOT NULL,
    [customerId] INT,
    [lastLoginAt] DATETIME2,
    CONSTRAINT [Users_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Users_username_key] UNIQUE NONCLUSTERED ([username]),
    CONSTRAINT [Users_email_key] UNIQUE NONCLUSTERED ([email])
);

-- CreateTable
CREATE TABLE [dbo].[Roles] (
    [id] INT NOT NULL IDENTITY(1,1),
    [name] NVARCHAR(1000) NOT NULL,
    [description] NVARCHAR(1000),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Roles_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [Roles_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Roles_name_key] UNIQUE NONCLUSTERED ([name])
);

-- CreateTable
CREATE TABLE [dbo].[Permissions] (
    [id] INT NOT NULL IDENTITY(1,1),
    [name] NVARCHAR(1000) NOT NULL,
    [module] NVARCHAR(1000) NOT NULL,
    [description] NVARCHAR(1000),
    CONSTRAINT [Permissions_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Permissions_name_key] UNIQUE NONCLUSTERED ([name])
);

-- CreateTable
CREATE TABLE [dbo].[RolePermissions] (
    [roleId] INT NOT NULL,
    [permissionId] INT NOT NULL,
    CONSTRAINT [RolePermissions_pkey] PRIMARY KEY CLUSTERED ([roleId],[permissionId])
);

-- CreateTable
CREATE TABLE [dbo].[Branches] (
    [id] INT NOT NULL IDENTITY(1,1),
    [name] NVARCHAR(1000) NOT NULL,
    [city] NVARCHAR(1000) NOT NULL,
    [address] NVARCHAR(1000) NOT NULL,
    [phone] NVARCHAR(1000),
    [isActive] BIT NOT NULL CONSTRAINT [Branches_isActive_df] DEFAULT 1,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Branches_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [Branches_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[Customers] (
    [id] INT NOT NULL IDENTITY(1,1),
    [fullName] NVARCHAR(1000) NOT NULL,
    [cnic] NVARCHAR(1000) NOT NULL,
    [email] NVARCHAR(1000),
    [phone] NVARCHAR(1000) NOT NULL,
    [address] NVARCHAR(1000),
    [licenseNumber] NVARCHAR(1000) NOT NULL,
    [licenseExpiry] DATETIME2 NOT NULL,
    [notes] NVARCHAR(1000),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Customers_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    [blacklistNote] NVARCHAR(1000),
    [isBlacklisted] BIT NOT NULL CONSTRAINT [Customers_isBlacklisted_df] DEFAULT 0,
    [verificationStatus] NVARCHAR(20) NOT NULL CONSTRAINT [Customers_verificationStatus_df] DEFAULT 'Pending',
    [verifiedAt] DATETIME2,
    [verifiedByEmployeeId] INT,
    [dateOfBirth] DATE,
    [licenseImageUrl] NVARCHAR(1000),
    [identityImageUrl] NVARCHAR(1000),
    CONSTRAINT [Customers_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Customers_cnic_key] UNIQUE NONCLUSTERED ([cnic])
);

-- CreateTable
CREATE TABLE [dbo].[Vehicles] (
    [id] INT NOT NULL IDENTITY(1,1),
    [registrationNumber] NVARCHAR(1000) NOT NULL,
    [make] NVARCHAR(1000) NOT NULL,
    [model] NVARCHAR(1000) NOT NULL,
    [year] INT NOT NULL,
    [color] NVARCHAR(1000) NOT NULL,
    [category] NVARCHAR(1000) NOT NULL,
    [dailyRate] DECIMAL(10,2) NOT NULL,
    [status] NVARCHAR(1000) NOT NULL CONSTRAINT [Vehicles_status_df] DEFAULT 'Available',
    [imageUrl] NVARCHAR(1000),
    [notes] NVARCHAR(1000),
    [branchId] INT NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Vehicles_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    [fuelType] NVARCHAR(1000) CONSTRAINT [Vehicles_fuelType_df] DEFAULT 'Petrol',
    [insuranceExpiry] DATETIME2,
    [registrationExpiry] DATETIME2,
    [currentOdometer] INT,
    [fitnessStatus] NVARCHAR(20) NOT NULL CONSTRAINT [Vehicles_fitnessStatus_df] DEFAULT 'PendingInspection',
    [fitnessClearedAt] DATETIME2,
    [fitnessClearedByEmployeeId] INT,
    [version] BIGINT NOT NULL CONSTRAINT [Vehicles_version_df] DEFAULT 1,
    CONSTRAINT [Vehicles_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Vehicles_registrationNumber_key] UNIQUE NONCLUSTERED ([registrationNumber])
);

-- CreateTable
CREATE TABLE [dbo].[Employees] (
    [id] INT NOT NULL IDENTITY(1,1),
    [fullName] NVARCHAR(1000) NOT NULL,
    [cnic] NVARCHAR(1000) NOT NULL,
    [email] NVARCHAR(1000),
    [phone] NVARCHAR(1000) NOT NULL,
    [hireDate] DATETIME2 NOT NULL,
    [isActive] BIT NOT NULL CONSTRAINT [Employees_isActive_df] DEFAULT 1,
    [roleId] INT NOT NULL,
    [branchId] INT NOT NULL,
    [userId] INT NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Employees_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [employeeType] NVARCHAR(20),
    CONSTRAINT [Employees_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Employees_cnic_key] UNIQUE NONCLUSTERED ([cnic]),
    CONSTRAINT [Employees_userId_key] UNIQUE NONCLUSTERED ([userId])
);

-- CreateTable
CREATE TABLE [dbo].[Bookings] (
    [id] INT NOT NULL IDENTITY(1,1),
    [bookingCode] NVARCHAR(1000) NOT NULL,
    [customerId] INT NOT NULL,
    [vehicleId] INT NOT NULL,
    [startDate] DATETIME2 NOT NULL,
    [endDate] DATETIME2 NOT NULL,
    [totalDays] INT NOT NULL,
    [totalAmount] DECIMAL(10,2) NOT NULL,
    [status] NVARCHAR(1000) NOT NULL CONSTRAINT [Bookings_status_df] DEFAULT 'Unconfirmed',
    [notes] NVARCHAR(1000),
    [processedById] INT,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Bookings_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    [depositReturned] BIT NOT NULL CONSTRAINT [Bookings_depositReturned_df] DEFAULT 0,
    [securityDeposit] DECIMAL(10,2),
    [rentalMode] NVARCHAR(20),
    [approvedAt] DATETIME2,
    [approvedByEmployeeId] INT,
    [cancelledAt] DATETIME2,
    [cancelledByEmployeeId] INT,
    [pickupBranchId] INT,
    [returnBranchId] INT,
    [checkoutAt] DATETIME2,
    [checkoutByEmployeeId] INT,
    [returnAuthorizedAt] DATETIME2,
    [returnAuthorizedByEmployeeId] INT,
    [lateFeeRateSnapshot] DECIMAL(6,4),
    [advancePaymentRateSnapshot] DECIMAL(6,4),
    [depositRateSnapshot] DECIMAL(6,4),
    [cancellationFreeHoursSnapshot] INT,
    [lateCancellationRateSnapshot] DECIMAL(6,4),
    [driverSurchargePerDaySnapshot] DECIMAL(10,2),
    [agreedDailyRateSnapshot] DECIMAL(10,2),
    [currencySnapshot] CHAR(3),
    [version] BIGINT NOT NULL CONSTRAINT [Bookings_version_df] DEFAULT 1,
    [resolutionRequiredAt] DATETIME2,
    [resolutionReason] NVARCHAR(500),
    CONSTRAINT [Bookings_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Bookings_bookingCode_key] UNIQUE NONCLUSTERED ([bookingCode])
);

-- CreateTable
CREATE TABLE [dbo].[Returns] (
    [id] INT NOT NULL IDENTITY(1,1),
    [bookingId] INT NOT NULL,
    [actualReturnDate] DATETIME2 NOT NULL,
    [lateDays] INT NOT NULL CONSTRAINT [Returns_lateDays_df] DEFAULT 0,
    [lateFee] DECIMAL(10,2) NOT NULL CONSTRAINT [Returns_lateFee_df] DEFAULT 0,
    [vehicleCondition] NVARCHAR(1000) NOT NULL,
    [notes] NVARCHAR(1000),
    [processedById] INT NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Returns_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [damageCharge] DECIMAL(10,2) CONSTRAINT [Returns_damageCharge_df] DEFAULT 0,
    [fuelLevelIn] NVARCHAR(1000),
    [fuelLevelOut] NVARCHAR(1000) CONSTRAINT [Returns_fuelLevelOut_df] DEFAULT 'Full',
    [odometerIn] INT,
    [odometerOut] INT,
    [returnStatus] NVARCHAR(20),
    [approvedAt] DATETIME2,
    [approvedByEmployeeId] INT,
    CONSTRAINT [Returns_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Returns_bookingId_key] UNIQUE NONCLUSTERED ([bookingId])
);

-- CreateTable
CREATE TABLE [dbo].[Payments] (
    [id] INT NOT NULL IDENTITY(1,1),
    [bookingId] INT NOT NULL,
    [amountPaid] DECIMAL(10,2) NOT NULL,
    [paymentMethod] NVARCHAR(1000) NOT NULL,
    [status] NVARCHAR(1000) NOT NULL CONSTRAINT [Payments_status_df] DEFAULT 'Unpaid',
    [paymentDate] DATETIME2,
    [receivedById] INT,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Payments_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [amountDue] DECIMAL(10,2),
    [refundedAmount] DECIMAL(10,2) NOT NULL CONSTRAINT [Payments_refundedAmount_df] DEFAULT 0,
    [reconciledAt] DATETIME2,
    CONSTRAINT [Payments_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Payments_bookingId_key] UNIQUE NONCLUSTERED ([bookingId])
);

-- CreateTable
CREATE TABLE [dbo].[MaintenanceRecords] (
    [id] INT NOT NULL IDENTITY(1,1),
    [vehicleId] INT NOT NULL,
    [maintenanceType] NVARCHAR(1000) NOT NULL,
    [scheduledDate] DATETIME2 NOT NULL,
    [completedDate] DATETIME2,
    [cost] DECIMAL(10,2),
    [notes] NVARCHAR(1000),
    [status] NVARCHAR(1000) NOT NULL CONSTRAINT [MaintenanceRecords_status_df] DEFAULT 'Scheduled',
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [MaintenanceRecords_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [workOrderId] INT,
    [odometer] INT,
    [fitnessResult] NVARCHAR(20),
    [clearedByEmployeeId] INT,
    [nextServiceDate] DATETIME2,
    [nextServiceOdometer] INT,
    CONSTRAINT [MaintenanceRecords_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[Expenses] (
    [id] INT NOT NULL IDENTITY(1,1),
    [expenseType] NVARCHAR(1000) NOT NULL,
    [description] NVARCHAR(1000),
    [amount] DECIMAL(10,2) NOT NULL,
    [expenseDate] DATETIME2 NOT NULL,
    [branchId] INT NOT NULL,
    [recordedById] INT NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Expenses_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [Expenses_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[Notifications] (
    [id] INT NOT NULL IDENTITY(1,1),
    [title] NVARCHAR(1000) NOT NULL,
    [message] NVARCHAR(1000) NOT NULL,
    [type] NVARCHAR(1000) NOT NULL,
    [isRead] BIT NOT NULL CONSTRAINT [Notifications_isRead_df] DEFAULT 0,
    [link] NVARCHAR(1000),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Notifications_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [userId] INT,
    [bookingId] INT,
    [eventDate] DATE,
    [deduplicationKey] NVARCHAR(200),
    CONSTRAINT [Notifications_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[BookingLogs] (
    [id] INT NOT NULL IDENTITY(1,1),
    [bookingId] INT NOT NULL,
    [action] NVARCHAR(1000) NOT NULL,
    [detail] NVARCHAR(1000),
    [userId] INT,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [BookingLogs_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [BookingLogs_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[AuditLogs] (
    [id] BIGINT NOT NULL IDENTITY(1,1),
    [userId] INT,
    [action] NVARCHAR(100) NOT NULL,
    [entityType] NVARCHAR(100) NOT NULL,
    [entityId] NVARCHAR(100),
    [detail] NVARCHAR(2000),
    [ipAddress] NVARCHAR(64),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [AuditLogs_createdAt_df] DEFAULT sysutcdatetime(),
    CONSTRAINT [AuditLogs_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[CancellationRequests] (
    [id] INT NOT NULL IDENTITY(1,1),
    [bookingId] INT NOT NULL,
    [requestedByUserId] INT NOT NULL,
    [reason] NVARCHAR(1000) NOT NULL,
    [status] NVARCHAR(20) NOT NULL CONSTRAINT [CancellationRequests_status_df] DEFAULT 'Pending',
    [decisionByEmployeeId] INT,
    [decisionAt] DATETIME2,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [CancellationRequests_createdAt_df] DEFAULT sysutcdatetime(),
    CONSTRAINT [CancellationRequests_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[DriverAssignments] (
    [id] INT NOT NULL IDENTITY(1,1),
    [bookingId] INT NOT NULL,
    [driverEmployeeId] INT NOT NULL,
    [assignedByEmployeeId] INT NOT NULL,
    [plannedStart] DATETIME2 NOT NULL,
    [plannedEnd] DATETIME2 NOT NULL,
    [acceptedAt] DATETIME2,
    [actualStart] DATETIME2,
    [actualEnd] DATETIME2,
    [status] NVARCHAR(20) NOT NULL,
    [rejectionReason] NVARCHAR(1000),
    [startMileage] INT,
    [endMileage] INT,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [DriverAssignments_createdAt_df] DEFAULT sysutcdatetime(),
    [updatedAt] DATETIME2 NOT NULL CONSTRAINT [DriverAssignments_updatedAt_df] DEFAULT sysutcdatetime(),
    [version] BIGINT NOT NULL CONSTRAINT [DriverAssignments_version_df] DEFAULT 1,
    CONSTRAINT [DriverAssignments_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[DriverProfiles] (
    [employeeId] INT NOT NULL,
    [licenseNumber] NVARCHAR(50) NOT NULL,
    [licenseExpiry] DATE NOT NULL,
    [availabilityStatus] NVARCHAR(20) NOT NULL CONSTRAINT [DriverProfiles_availability_df] DEFAULT 'Available',
    [emergencyContactName] NVARCHAR(150),
    [emergencyContactPhone] NVARCHAR(30),
    CONSTRAINT [DriverProfiles_pkey] PRIMARY KEY CLUSTERED ([employeeId])
);

-- CreateTable
CREATE TABLE [dbo].[DriverUnavailability] (
    [id] INT NOT NULL IDENTITY(1,1),
    [driverEmployeeId] INT NOT NULL,
    [startAt] DATETIME2 NOT NULL,
    [endAt] DATETIME2 NOT NULL,
    [type] NVARCHAR(20) NOT NULL,
    [reason] NVARCHAR(1000),
    [status] NVARCHAR(20) NOT NULL CONSTRAINT [DriverUnavailability_status_df] DEFAULT 'Requested',
    [requestedAt] DATETIME2 NOT NULL CONSTRAINT [DriverUnavailability_requestedAt_df] DEFAULT sysutcdatetime(),
    [decidedByEmployeeId] INT,
    [decidedAt] DATETIME2,
    CONSTRAINT [DriverUnavailability_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[Feedback] (
    [id] INT NOT NULL IDENTITY(1,1),
    [bookingId] INT NOT NULL,
    [driverAssignmentId] INT,
    [vehicleRating] TINYINT NOT NULL,
    [driverRating] TINYINT,
    [comment] NVARCHAR(2000),
    [moderationStatus] NVARCHAR(20) NOT NULL CONSTRAINT [Feedback_moderation_df] DEFAULT 'Pending',
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Feedback_createdAt_df] DEFAULT sysutcdatetime(),
    [updatedAt] DATETIME2 NOT NULL CONSTRAINT [Feedback_updatedAt_df] DEFAULT sysutcdatetime(),
    CONSTRAINT [Feedback_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Feedback_booking_key] UNIQUE NONCLUSTERED ([bookingId])
);

-- CreateTable
CREATE TABLE [dbo].[Incidents] (
    [id] INT NOT NULL IDENTITY(1,1),
    [bookingId] INT NOT NULL,
    [reportedByUserId] INT NOT NULL,
    [driverAssignmentId] INT,
    [type] NVARCHAR(50) NOT NULL,
    [description] NVARCHAR(2000) NOT NULL,
    [occurredAt] DATETIME2 NOT NULL,
    [location] NVARCHAR(500),
    [severity] NVARCHAR(20) NOT NULL,
    [status] NVARCHAR(20) NOT NULL CONSTRAINT [Incidents_status_df] DEFAULT 'Open',
    [resolution] NVARCHAR(2000),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Incidents_createdAt_df] DEFAULT sysutcdatetime(),
    [updatedAt] DATETIME2 NOT NULL CONSTRAINT [Incidents_updatedAt_df] DEFAULT sysutcdatetime(),
    CONSTRAINT [Incidents_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[Inspections] (
    [id] INT NOT NULL IDENTITY(1,1),
    [vehicleId] INT NOT NULL,
    [bookingId] INT,
    [workOrderId] INT,
    [inspectionType] NVARCHAR(30) NOT NULL,
    [inspectorEmployeeId] INT NOT NULL,
    [odometer] INT,
    [fuelLevel] NVARCHAR(20),
    [conditionResult] NVARCHAR(20) NOT NULL,
    [notes] NVARCHAR(2000),
    [inspectedAt] DATETIME2 NOT NULL CONSTRAINT [Inspections_inspectedAt_df] DEFAULT sysutcdatetime(),
    CONSTRAINT [Inspections_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[Parts] (
    [id] INT NOT NULL IDENTITY(1,1),
    [sku] NVARCHAR(50) NOT NULL,
    [name] NVARCHAR(200) NOT NULL,
    [unit] NVARCHAR(30) NOT NULL,
    [currentReferenceCost] DECIMAL(10,2),
    [isActive] BIT NOT NULL CONSTRAINT [Parts_active_df] DEFAULT 1,
    CONSTRAINT [Parts_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Parts_sku_key] UNIQUE NONCLUSTERED ([sku])
);

-- CreateTable
CREATE TABLE [dbo].[PaymentTransactions] (
    [id] BIGINT NOT NULL IDENTITY(1,1),
    [paymentId] INT NOT NULL,
    [parentTransactionId] BIGINT,
    [type] NVARCHAR(30) NOT NULL,
    [amount] DECIMAL(10,2) NOT NULL,
    [method] NVARCHAR(30),
    [externalReference] NVARCHAR(200),
    [evidenceUrl] NVARCHAR(1000),
    [status] NVARCHAR(20) NOT NULL CONSTRAINT [PaymentTransactions_status_df] DEFAULT 'Submitted',
    [submittedByUserId] INT,
    [verifiedByEmployeeId] INT,
    [verifiedAt] DATETIME2,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [PaymentTransactions_createdAt_df] DEFAULT sysutcdatetime(),
    [receiptNumber] NVARCHAR(50),
    [idempotencyKey] NVARCHAR(100) NOT NULL,
    CONSTRAINT [PaymentTransactions_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [PaymentTransactions_idempotency_unique] UNIQUE NONCLUSTERED ([idempotencyKey])
);

-- CreateTable
CREATE TABLE [dbo].[PolicySettings] (
    [id] INT NOT NULL IDENTITY(1,1),
    [key] NVARCHAR(100) NOT NULL,
    [decimalValue] DECIMAL(18,4),
    [stringValue] NVARCHAR(500),
    [description] NVARCHAR(500),
    [updatedByEmployeeId] INT,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [PolicySettings_createdAt_df] DEFAULT sysutcdatetime(),
    [updatedAt] DATETIME2 NOT NULL CONSTRAINT [PolicySettings_updatedAt_df] DEFAULT sysutcdatetime(),
    CONSTRAINT [PolicySettings_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [PolicySettings_key_key] UNIQUE NONCLUSTERED ([key])
);

-- CreateTable
CREATE TABLE [dbo].[RepairRequests] (
    [id] INT NOT NULL IDENTITY(1,1),
    [vehicleId] INT NOT NULL,
    [bookingId] INT,
    [incidentId] INT,
    [reportedByUserId] INT NOT NULL,
    [description] NVARCHAR(2000) NOT NULL,
    [priority] NVARCHAR(20) NOT NULL,
    [status] NVARCHAR(20) NOT NULL CONSTRAINT [RepairRequests_status_df] DEFAULT 'Open',
    [triagedByEmployeeId] INT,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [RepairRequests_createdAt_df] DEFAULT sysutcdatetime(),
    [updatedAt] DATETIME2 NOT NULL CONSTRAINT [RepairRequests_updatedAt_df] DEFAULT sysutcdatetime(),
    CONSTRAINT [RepairRequests_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[ServiceProviders] (
    [id] INT NOT NULL IDENTITY(1,1),
    [name] NVARCHAR(200) NOT NULL,
    [phone] NVARCHAR(30),
    [email] NVARCHAR(200),
    [address] NVARCHAR(500),
    [referenceNumber] NVARCHAR(100),
    [isActive] BIT NOT NULL CONSTRAINT [ServiceProviders_active_df] DEFAULT 1,
    CONSTRAINT [ServiceProviders_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[WorkOrderParts] (
    [workOrderId] INT NOT NULL,
    [partId] INT NOT NULL,
    [quantityUsed] DECIMAL(10,2) NOT NULL,
    [unitCostSnapshot] DECIMAL(10,2) NOT NULL,
    CONSTRAINT [WorkOrderParts_pkey] PRIMARY KEY CLUSTERED ([workOrderId],[partId])
);

-- CreateTable
CREATE TABLE [dbo].[WorkOrders] (
    [id] INT NOT NULL IDENTITY(1,1),
    [vehicleId] INT NOT NULL,
    [repairRequestId] INT,
    [providerId] INT,
    [assignedMaintenanceEmployeeId] INT NOT NULL,
    [scheduledStart] DATETIME2 NOT NULL,
    [scheduledEnd] DATETIME2 NOT NULL,
    [actualStart] DATETIME2,
    [actualEnd] DATETIME2,
    [status] NVARCHAR(30) NOT NULL CONSTRAINT [WorkOrders_status_df] DEFAULT 'Draft',
    [diagnosis] NVARCHAR(2000),
    [laborCost] DECIMAL(10,2) NOT NULL CONSTRAINT [WorkOrders_labor_df] DEFAULT 0,
    [fitnessDecision] NVARCHAR(20),
    [version] BIGINT NOT NULL CONSTRAINT [WorkOrders_version_df] DEFAULT 1,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [WorkOrders_createdAt_df] DEFAULT sysutcdatetime(),
    [updatedAt] DATETIME2 NOT NULL CONSTRAINT [WorkOrders_updatedAt_df] DEFAULT sysutcdatetime(),
    CONSTRAINT [WorkOrders_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Bookings_schedule_idx] ON [dbo].[Bookings]([vehicleId], [status], [startDate], [endDate]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Notifications_user_read_idx] ON [dbo].[Notifications]([userId], [isRead], [createdAt]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [AuditLogs_entity_idx] ON [dbo].[AuditLogs]([entityType], [entityId], [createdAt]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [DriverAssignments_schedule_idx] ON [dbo].[DriverAssignments]([driverEmployeeId], [status], [plannedStart], [plannedEnd]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [DriverUnavailability_schedule_idx] ON [dbo].[DriverUnavailability]([driverEmployeeId], [status], [startAt], [endAt]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [WorkOrders_schedule_idx] ON [dbo].[WorkOrders]([vehicleId], [status], [scheduledStart], [scheduledEnd]);

-- AddForeignKey
ALTER TABLE [dbo].[Users] ADD CONSTRAINT [Users_customerId_fkey] FOREIGN KEY ([customerId]) REFERENCES [dbo].[Customers]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Users] ADD CONSTRAINT [Users_roleId_fkey] FOREIGN KEY ([roleId]) REFERENCES [dbo].[Roles]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[RolePermissions] ADD CONSTRAINT [RolePermissions_permissionId_fkey] FOREIGN KEY ([permissionId]) REFERENCES [dbo].[Permissions]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[RolePermissions] ADD CONSTRAINT [RolePermissions_roleId_fkey] FOREIGN KEY ([roleId]) REFERENCES [dbo].[Roles]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[Customers] ADD CONSTRAINT [Customers_verifiedBy_fkey] FOREIGN KEY ([verifiedByEmployeeId]) REFERENCES [dbo].[Employees]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Vehicles] ADD CONSTRAINT [Vehicles_branchId_fkey] FOREIGN KEY ([branchId]) REFERENCES [dbo].[Branches]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[Vehicles] ADD CONSTRAINT [Vehicles_fitnessClearedBy_fkey] FOREIGN KEY ([fitnessClearedByEmployeeId]) REFERENCES [dbo].[Employees]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Employees] ADD CONSTRAINT [Employees_branchId_fkey] FOREIGN KEY ([branchId]) REFERENCES [dbo].[Branches]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Employees] ADD CONSTRAINT [Employees_roleId_fkey] FOREIGN KEY ([roleId]) REFERENCES [dbo].[Roles]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Employees] ADD CONSTRAINT [Employees_userId_fkey] FOREIGN KEY ([userId]) REFERENCES [dbo].[Users]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Bookings] ADD CONSTRAINT [Bookings_approvedBy_fkey] FOREIGN KEY ([approvedByEmployeeId]) REFERENCES [dbo].[Employees]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Bookings] ADD CONSTRAINT [Bookings_cancelledBy_fkey] FOREIGN KEY ([cancelledByEmployeeId]) REFERENCES [dbo].[Employees]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Bookings] ADD CONSTRAINT [Bookings_checkoutBy_fkey] FOREIGN KEY ([checkoutByEmployeeId]) REFERENCES [dbo].[Employees]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Bookings] ADD CONSTRAINT [Bookings_customerId_fkey] FOREIGN KEY ([customerId]) REFERENCES [dbo].[Customers]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[Bookings] ADD CONSTRAINT [Bookings_pickupBranch_fkey] FOREIGN KEY ([pickupBranchId]) REFERENCES [dbo].[Branches]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Bookings] ADD CONSTRAINT [Bookings_processedById_fkey] FOREIGN KEY ([processedById]) REFERENCES [dbo].[Employees]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Bookings] ADD CONSTRAINT [Bookings_returnAuthorizedBy_fkey] FOREIGN KEY ([returnAuthorizedByEmployeeId]) REFERENCES [dbo].[Employees]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Bookings] ADD CONSTRAINT [Bookings_returnBranch_fkey] FOREIGN KEY ([returnBranchId]) REFERENCES [dbo].[Branches]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Bookings] ADD CONSTRAINT [Bookings_vehicleId_fkey] FOREIGN KEY ([vehicleId]) REFERENCES [dbo].[Vehicles]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Returns] ADD CONSTRAINT [Returns_approvedBy_fkey] FOREIGN KEY ([approvedByEmployeeId]) REFERENCES [dbo].[Employees]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Returns] ADD CONSTRAINT [Returns_bookingId_fkey] FOREIGN KEY ([bookingId]) REFERENCES [dbo].[Bookings]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Returns] ADD CONSTRAINT [Returns_processedById_fkey] FOREIGN KEY ([processedById]) REFERENCES [dbo].[Employees]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Payments] ADD CONSTRAINT [Payments_bookingId_fkey] FOREIGN KEY ([bookingId]) REFERENCES [dbo].[Bookings]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Payments] ADD CONSTRAINT [Payments_receivedById_fkey] FOREIGN KEY ([receivedById]) REFERENCES [dbo].[Employees]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[MaintenanceRecords] ADD CONSTRAINT [MaintenanceRecords_clearedBy_fkey] FOREIGN KEY ([clearedByEmployeeId]) REFERENCES [dbo].[Employees]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[MaintenanceRecords] ADD CONSTRAINT [MaintenanceRecords_vehicleId_fkey] FOREIGN KEY ([vehicleId]) REFERENCES [dbo].[Vehicles]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[MaintenanceRecords] ADD CONSTRAINT [MaintenanceRecords_workOrder_fkey] FOREIGN KEY ([workOrderId]) REFERENCES [dbo].[WorkOrders]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Expenses] ADD CONSTRAINT [Expenses_branchId_fkey] FOREIGN KEY ([branchId]) REFERENCES [dbo].[Branches]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Expenses] ADD CONSTRAINT [Expenses_recordedById_fkey] FOREIGN KEY ([recordedById]) REFERENCES [dbo].[Employees]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Notifications] ADD CONSTRAINT [Notifications_booking_fkey] FOREIGN KEY ([bookingId]) REFERENCES [dbo].[Bookings]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Notifications] ADD CONSTRAINT [Notifications_user_fkey] FOREIGN KEY ([userId]) REFERENCES [dbo].[Users]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[BookingLogs] ADD CONSTRAINT [BookingLogs_bookingId_fkey] FOREIGN KEY ([bookingId]) REFERENCES [dbo].[Bookings]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[BookingLogs] ADD CONSTRAINT [BookingLogs_user_fkey] FOREIGN KEY ([userId]) REFERENCES [dbo].[Users]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[AuditLogs] ADD CONSTRAINT [AuditLogs_user_fkey] FOREIGN KEY ([userId]) REFERENCES [dbo].[Users]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[CancellationRequests] ADD CONSTRAINT [CancellationRequests_booking_fkey] FOREIGN KEY ([bookingId]) REFERENCES [dbo].[Bookings]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[CancellationRequests] ADD CONSTRAINT [CancellationRequests_decisionBy_fkey] FOREIGN KEY ([decisionByEmployeeId]) REFERENCES [dbo].[Employees]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[CancellationRequests] ADD CONSTRAINT [CancellationRequests_user_fkey] FOREIGN KEY ([requestedByUserId]) REFERENCES [dbo].[Users]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[DriverAssignments] ADD CONSTRAINT [DriverAssignments_assignedBy_fkey] FOREIGN KEY ([assignedByEmployeeId]) REFERENCES [dbo].[Employees]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[DriverAssignments] ADD CONSTRAINT [DriverAssignments_booking_fkey] FOREIGN KEY ([bookingId]) REFERENCES [dbo].[Bookings]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[DriverAssignments] ADD CONSTRAINT [DriverAssignments_driver_fkey] FOREIGN KEY ([driverEmployeeId]) REFERENCES [dbo].[Employees]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[DriverProfiles] ADD CONSTRAINT [DriverProfiles_employee_fkey] FOREIGN KEY ([employeeId]) REFERENCES [dbo].[Employees]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[DriverUnavailability] ADD CONSTRAINT [DriverUnavailability_decidedBy_fkey] FOREIGN KEY ([decidedByEmployeeId]) REFERENCES [dbo].[Employees]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[DriverUnavailability] ADD CONSTRAINT [DriverUnavailability_driver_fkey] FOREIGN KEY ([driverEmployeeId]) REFERENCES [dbo].[Employees]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Feedback] ADD CONSTRAINT [Feedback_assignment_fkey] FOREIGN KEY ([driverAssignmentId]) REFERENCES [dbo].[DriverAssignments]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Feedback] ADD CONSTRAINT [Feedback_booking_fkey] FOREIGN KEY ([bookingId]) REFERENCES [dbo].[Bookings]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Incidents] ADD CONSTRAINT [Incidents_assignment_fkey] FOREIGN KEY ([driverAssignmentId]) REFERENCES [dbo].[DriverAssignments]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Incidents] ADD CONSTRAINT [Incidents_booking_fkey] FOREIGN KEY ([bookingId]) REFERENCES [dbo].[Bookings]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Incidents] ADD CONSTRAINT [Incidents_reportedBy_fkey] FOREIGN KEY ([reportedByUserId]) REFERENCES [dbo].[Users]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Inspections] ADD CONSTRAINT [Inspections_booking_fkey] FOREIGN KEY ([bookingId]) REFERENCES [dbo].[Bookings]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Inspections] ADD CONSTRAINT [Inspections_inspector_fkey] FOREIGN KEY ([inspectorEmployeeId]) REFERENCES [dbo].[Employees]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Inspections] ADD CONSTRAINT [Inspections_vehicle_fkey] FOREIGN KEY ([vehicleId]) REFERENCES [dbo].[Vehicles]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Inspections] ADD CONSTRAINT [Inspections_workOrder_fkey] FOREIGN KEY ([workOrderId]) REFERENCES [dbo].[WorkOrders]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[PaymentTransactions] ADD CONSTRAINT [PaymentTransactions_parent_fkey] FOREIGN KEY ([parentTransactionId]) REFERENCES [dbo].[PaymentTransactions]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[PaymentTransactions] ADD CONSTRAINT [PaymentTransactions_payment_fkey] FOREIGN KEY ([paymentId]) REFERENCES [dbo].[Payments]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[PaymentTransactions] ADD CONSTRAINT [PaymentTransactions_submittedBy_fkey] FOREIGN KEY ([submittedByUserId]) REFERENCES [dbo].[Users]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[PaymentTransactions] ADD CONSTRAINT [PaymentTransactions_verifiedBy_fkey] FOREIGN KEY ([verifiedByEmployeeId]) REFERENCES [dbo].[Employees]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[PolicySettings] ADD CONSTRAINT [PolicySettings_updatedBy_fkey] FOREIGN KEY ([updatedByEmployeeId]) REFERENCES [dbo].[Employees]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[RepairRequests] ADD CONSTRAINT [RepairRequests_booking_fkey] FOREIGN KEY ([bookingId]) REFERENCES [dbo].[Bookings]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[RepairRequests] ADD CONSTRAINT [RepairRequests_incident_fkey] FOREIGN KEY ([incidentId]) REFERENCES [dbo].[Incidents]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[RepairRequests] ADD CONSTRAINT [RepairRequests_reportedBy_fkey] FOREIGN KEY ([reportedByUserId]) REFERENCES [dbo].[Users]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[RepairRequests] ADD CONSTRAINT [RepairRequests_triagedBy_fkey] FOREIGN KEY ([triagedByEmployeeId]) REFERENCES [dbo].[Employees]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[RepairRequests] ADD CONSTRAINT [RepairRequests_vehicle_fkey] FOREIGN KEY ([vehicleId]) REFERENCES [dbo].[Vehicles]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[WorkOrderParts] ADD CONSTRAINT [WorkOrderParts_part_fkey] FOREIGN KEY ([partId]) REFERENCES [dbo].[Parts]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[WorkOrderParts] ADD CONSTRAINT [WorkOrderParts_workOrder_fkey] FOREIGN KEY ([workOrderId]) REFERENCES [dbo].[WorkOrders]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[WorkOrders] ADD CONSTRAINT [WorkOrders_assignedMaintenance_fkey] FOREIGN KEY ([assignedMaintenanceEmployeeId]) REFERENCES [dbo].[Employees]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[WorkOrders] ADD CONSTRAINT [WorkOrders_provider_fkey] FOREIGN KEY ([providerId]) REFERENCES [dbo].[ServiceProviders]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[WorkOrders] ADD CONSTRAINT [WorkOrders_repairRequest_fkey] FOREIGN KEY ([repairRequestId]) REFERENCES [dbo].[RepairRequests]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[WorkOrders] ADD CONSTRAINT [WorkOrders_vehicle_fkey] FOREIGN KEY ([vehicleId]) REFERENCES [dbo].[Vehicles]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- Business CHECK constraints retained from the reviewed migrations.
ALTER TABLE [dbo].[Bookings] ADD CONSTRAINT [CK_Bookings_RentalMode] CHECK ([rentalMode] IS NULL OR [rentalMode] IN ('SelfDrive','WithDriver'));
ALTER TABLE [dbo].[Customers] ADD CONSTRAINT [CK_Customers_Verification] CHECK ([verificationStatus] IN ('Pending','Verified','Rejected'));
ALTER TABLE [dbo].[Employees] ADD CONSTRAINT [CK_Employees_Type] CHECK ([employeeType] IS NULL OR [employeeType] IN ('Admin','Driver','Maintenance'));
ALTER TABLE [dbo].[Vehicles] ADD CONSTRAINT [CK_Vehicles_Fitness] CHECK ([fitnessStatus] IN ('PendingInspection','Fit','Unfit'));
ALTER TABLE [dbo].[DriverAssignments] ADD CONSTRAINT [CK_DriverAssignments_Dates] CHECK ([plannedEnd]>[plannedStart] AND ([endMileage] IS NULL OR [startMileage] IS NULL OR [endMileage]>=[startMileage]));
ALTER TABLE [dbo].[DriverUnavailability] ADD CONSTRAINT [CK_DriverUnavailability_Dates] CHECK ([endAt]>[startAt]);
ALTER TABLE [dbo].[PaymentTransactions] ADD CONSTRAINT [CK_PaymentTransactions_Type] CHECK ([type] IN ('Charge','Credit','Payment','Refund','DepositCollection','DepositDeduction','DepositRefund'));
ALTER TABLE [dbo].[PaymentTransactions] ADD CONSTRAINT [CK_PaymentTransactions_Status] CHECK ([status] IN ('Submitted','Verified','Rejected'));
ALTER TABLE [dbo].[PaymentTransactions] ADD CONSTRAINT [CK_PaymentTransactions_Amount] CHECK ([amount]>0);
ALTER TABLE [dbo].[WorkOrders] ADD CONSTRAINT [CK_WorkOrders_Dates] CHECK ([scheduledEnd]>[scheduledStart] AND [laborCost]>=0);
ALTER TABLE [dbo].[WorkOrderParts] ADD CONSTRAINT [CK_WorkOrderParts_Values] CHECK ([quantityUsed]>0 AND [unitCostSnapshot]>=0);
ALTER TABLE [dbo].[Feedback] ADD CONSTRAINT [CK_Feedback_Ratings] CHECK ([vehicleRating] BETWEEN 1 AND 5 AND ([driverRating] IS NULL OR [driverRating] BETWEEN 1 AND 5));

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
