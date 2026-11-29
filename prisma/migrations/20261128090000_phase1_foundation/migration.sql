SET NOCOUNT ON;
SET XACT_ABORT ON;
BEGIN TRAN;

-- Non-destructive extensions. Legacy rows remain valid; unknown historical snapshots stay NULL.
IF COL_LENGTH('dbo.Users','customerId') IS NULL ALTER TABLE dbo.Users ADD customerId INT NULL, lastLoginAt DATETIME2 NULL;
IF COL_LENGTH('dbo.Customers','verificationStatus') IS NULL ALTER TABLE dbo.Customers ADD verificationStatus NVARCHAR(20) NOT NULL CONSTRAINT Customers_verificationStatus_df DEFAULT 'Pending', verifiedAt DATETIME2 NULL, verifiedByEmployeeId INT NULL, dateOfBirth DATE NULL, licenseImageUrl NVARCHAR(1000) NULL, identityImageUrl NVARCHAR(1000) NULL;
IF COL_LENGTH('dbo.Vehicles','currentOdometer') IS NULL ALTER TABLE dbo.Vehicles ADD currentOdometer INT NULL, fitnessStatus NVARCHAR(20) NOT NULL CONSTRAINT Vehicles_fitnessStatus_df DEFAULT 'PendingInspection', fitnessClearedAt DATETIME2 NULL, fitnessClearedByEmployeeId INT NULL, version BIGINT NOT NULL CONSTRAINT Vehicles_version_df DEFAULT 1;
IF COL_LENGTH('dbo.Employees','employeeType') IS NULL ALTER TABLE dbo.Employees ADD employeeType NVARCHAR(20) NULL;
IF COL_LENGTH('dbo.Bookings','rentalMode') IS NULL ALTER TABLE dbo.Bookings ADD rentalMode NVARCHAR(20) NULL, approvedAt DATETIME2 NULL, approvedByEmployeeId INT NULL, cancelledAt DATETIME2 NULL, cancelledByEmployeeId INT NULL, pickupBranchId INT NULL, returnBranchId INT NULL, checkoutAt DATETIME2 NULL, checkoutByEmployeeId INT NULL, returnAuthorizedAt DATETIME2 NULL, returnAuthorizedByEmployeeId INT NULL, lateFeeRateSnapshot DECIMAL(6,4) NULL, advancePaymentRateSnapshot DECIMAL(6,4) NULL, depositRateSnapshot DECIMAL(6,4) NULL, cancellationFreeHoursSnapshot INT NULL, lateCancellationRateSnapshot DECIMAL(6,4) NULL, driverSurchargePerDaySnapshot DECIMAL(10,2) NULL, currencySnapshot CHAR(3) NULL, version BIGINT NOT NULL CONSTRAINT Bookings_version_df DEFAULT 1;
IF COL_LENGTH('dbo.Payments','amountDue') IS NULL ALTER TABLE dbo.Payments ADD amountDue DECIMAL(10,2) NULL, refundedAmount DECIMAL(10,2) NOT NULL CONSTRAINT Payments_refundedAmount_df DEFAULT 0, reconciledAt DATETIME2 NULL;
IF COL_LENGTH('dbo.Returns','returnStatus') IS NULL ALTER TABLE dbo.Returns ADD returnStatus NVARCHAR(20) NULL, approvedAt DATETIME2 NULL, approvedByEmployeeId INT NULL;
IF COL_LENGTH('dbo.MaintenanceRecords','workOrderId') IS NULL ALTER TABLE dbo.MaintenanceRecords ADD workOrderId INT NULL, odometer INT NULL, fitnessResult NVARCHAR(20) NULL, clearedByEmployeeId INT NULL, nextServiceDate DATETIME2 NULL, nextServiceOdometer INT NULL;
IF COL_LENGTH('dbo.Notifications','userId') IS NULL ALTER TABLE dbo.Notifications ADD userId INT NULL, bookingId INT NULL, eventDate DATE NULL, deduplicationKey NVARCHAR(200) NULL;

IF OBJECT_ID('dbo.PolicySettings','U') IS NULL CREATE TABLE dbo.PolicySettings(
 id INT IDENTITY(1,1) NOT NULL CONSTRAINT PolicySettings_pkey PRIMARY KEY,
 [key] NVARCHAR(100) NOT NULL, decimalValue DECIMAL(18,4) NULL, stringValue NVARCHAR(500) NULL,
 description NVARCHAR(500) NULL, updatedByEmployeeId INT NULL, createdAt DATETIME2 NOT NULL CONSTRAINT PolicySettings_createdAt_df DEFAULT SYSUTCDATETIME(), updatedAt DATETIME2 NOT NULL CONSTRAINT PolicySettings_updatedAt_df DEFAULT SYSUTCDATETIME(),
 CONSTRAINT PolicySettings_key_key UNIQUE([key])
);
IF OBJECT_ID('dbo.AuditLogs','U') IS NULL CREATE TABLE dbo.AuditLogs(
 id BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT AuditLogs_pkey PRIMARY KEY, userId INT NULL, action NVARCHAR(100) NOT NULL, entityType NVARCHAR(100) NOT NULL, entityId NVARCHAR(100) NULL, detail NVARCHAR(2000) NULL, ipAddress NVARCHAR(64) NULL, createdAt DATETIME2 NOT NULL CONSTRAINT AuditLogs_createdAt_df DEFAULT SYSUTCDATETIME()
);
IF OBJECT_ID('dbo.DriverProfiles','U') IS NULL CREATE TABLE dbo.DriverProfiles(
 employeeId INT NOT NULL CONSTRAINT DriverProfiles_pkey PRIMARY KEY, licenseNumber NVARCHAR(50) NOT NULL, licenseExpiry DATE NOT NULL, availabilityStatus NVARCHAR(20) NOT NULL CONSTRAINT DriverProfiles_availability_df DEFAULT 'Available', emergencyContactName NVARCHAR(150) NULL, emergencyContactPhone NVARCHAR(30) NULL
);
IF OBJECT_ID('dbo.DriverAssignments','U') IS NULL CREATE TABLE dbo.DriverAssignments(
 id INT IDENTITY(1,1) NOT NULL CONSTRAINT DriverAssignments_pkey PRIMARY KEY, bookingId INT NOT NULL, driverEmployeeId INT NOT NULL, assignedByEmployeeId INT NOT NULL, plannedStart DATETIME2 NOT NULL, plannedEnd DATETIME2 NOT NULL, acceptedAt DATETIME2 NULL, actualStart DATETIME2 NULL, actualEnd DATETIME2 NULL, status NVARCHAR(20) NOT NULL, rejectionReason NVARCHAR(1000) NULL, startMileage INT NULL, endMileage INT NULL, createdAt DATETIME2 NOT NULL CONSTRAINT DriverAssignments_createdAt_df DEFAULT SYSUTCDATETIME(), updatedAt DATETIME2 NOT NULL CONSTRAINT DriverAssignments_updatedAt_df DEFAULT SYSUTCDATETIME(), version BIGINT NOT NULL CONSTRAINT DriverAssignments_version_df DEFAULT 1
);
IF OBJECT_ID('dbo.DriverUnavailability','U') IS NULL CREATE TABLE dbo.DriverUnavailability(
 id INT IDENTITY(1,1) NOT NULL CONSTRAINT DriverUnavailability_pkey PRIMARY KEY, driverEmployeeId INT NOT NULL, startAt DATETIME2 NOT NULL, endAt DATETIME2 NOT NULL, [type] NVARCHAR(20) NOT NULL, reason NVARCHAR(1000) NULL, status NVARCHAR(20) NOT NULL CONSTRAINT DriverUnavailability_status_df DEFAULT 'Requested', requestedAt DATETIME2 NOT NULL CONSTRAINT DriverUnavailability_requestedAt_df DEFAULT SYSUTCDATETIME(), decidedByEmployeeId INT NULL, decidedAt DATETIME2 NULL
);
IF OBJECT_ID('dbo.CancellationRequests','U') IS NULL CREATE TABLE dbo.CancellationRequests(
 id INT IDENTITY(1,1) NOT NULL CONSTRAINT CancellationRequests_pkey PRIMARY KEY, bookingId INT NOT NULL, requestedByUserId INT NOT NULL, reason NVARCHAR(1000) NOT NULL, status NVARCHAR(20) NOT NULL CONSTRAINT CancellationRequests_status_df DEFAULT 'Pending', decisionByEmployeeId INT NULL, decisionAt DATETIME2 NULL, createdAt DATETIME2 NOT NULL CONSTRAINT CancellationRequests_createdAt_df DEFAULT SYSUTCDATETIME()
);
IF OBJECT_ID('dbo.PaymentTransactions','U') IS NULL CREATE TABLE dbo.PaymentTransactions(
 id BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PaymentTransactions_pkey PRIMARY KEY, paymentId INT NOT NULL, parentTransactionId BIGINT NULL, [type] NVARCHAR(30) NOT NULL, amount DECIMAL(10,2) NOT NULL, method NVARCHAR(30) NULL, externalReference NVARCHAR(200) NULL, evidenceUrl NVARCHAR(1000) NULL, status NVARCHAR(20) NOT NULL CONSTRAINT PaymentTransactions_status_df DEFAULT 'Submitted', submittedByUserId INT NULL, verifiedByEmployeeId INT NULL, verifiedAt DATETIME2 NULL, createdAt DATETIME2 NOT NULL CONSTRAINT PaymentTransactions_createdAt_df DEFAULT SYSUTCDATETIME(), receiptNumber NVARCHAR(50) NULL, idempotencyKey NVARCHAR(100) NOT NULL
);
IF OBJECT_ID('dbo.Feedback','U') IS NULL CREATE TABLE dbo.Feedback(
 id INT IDENTITY(1,1) NOT NULL CONSTRAINT Feedback_pkey PRIMARY KEY, bookingId INT NOT NULL, driverAssignmentId INT NULL, vehicleRating TINYINT NOT NULL, driverRating TINYINT NULL, comment NVARCHAR(2000) NULL, moderationStatus NVARCHAR(20) NOT NULL CONSTRAINT Feedback_moderation_df DEFAULT 'Pending', createdAt DATETIME2 NOT NULL CONSTRAINT Feedback_createdAt_df DEFAULT SYSUTCDATETIME(), updatedAt DATETIME2 NOT NULL CONSTRAINT Feedback_updatedAt_df DEFAULT SYSUTCDATETIME(), CONSTRAINT Feedback_booking_key UNIQUE(bookingId)
);
IF OBJECT_ID('dbo.Incidents','U') IS NULL CREATE TABLE dbo.Incidents(
 id INT IDENTITY(1,1) NOT NULL CONSTRAINT Incidents_pkey PRIMARY KEY, bookingId INT NOT NULL, reportedByUserId INT NOT NULL, driverAssignmentId INT NULL, [type] NVARCHAR(50) NOT NULL, description NVARCHAR(2000) NOT NULL, occurredAt DATETIME2 NOT NULL, location NVARCHAR(500) NULL, severity NVARCHAR(20) NOT NULL, status NVARCHAR(20) NOT NULL CONSTRAINT Incidents_status_df DEFAULT 'Open', resolution NVARCHAR(2000) NULL, createdAt DATETIME2 NOT NULL CONSTRAINT Incidents_createdAt_df DEFAULT SYSUTCDATETIME(), updatedAt DATETIME2 NOT NULL CONSTRAINT Incidents_updatedAt_df DEFAULT SYSUTCDATETIME()
);
IF OBJECT_ID('dbo.RepairRequests','U') IS NULL CREATE TABLE dbo.RepairRequests(
 id INT IDENTITY(1,1) NOT NULL CONSTRAINT RepairRequests_pkey PRIMARY KEY, vehicleId INT NOT NULL, bookingId INT NULL, incidentId INT NULL, reportedByUserId INT NOT NULL, description NVARCHAR(2000) NOT NULL, priority NVARCHAR(20) NOT NULL, status NVARCHAR(20) NOT NULL CONSTRAINT RepairRequests_status_df DEFAULT 'Open', triagedByEmployeeId INT NULL, createdAt DATETIME2 NOT NULL CONSTRAINT RepairRequests_createdAt_df DEFAULT SYSUTCDATETIME(), updatedAt DATETIME2 NOT NULL CONSTRAINT RepairRequests_updatedAt_df DEFAULT SYSUTCDATETIME()
);
IF OBJECT_ID('dbo.ServiceProviders','U') IS NULL CREATE TABLE dbo.ServiceProviders(
 id INT IDENTITY(1,1) NOT NULL CONSTRAINT ServiceProviders_pkey PRIMARY KEY, name NVARCHAR(200) NOT NULL, phone NVARCHAR(30) NULL, email NVARCHAR(200) NULL, address NVARCHAR(500) NULL, referenceNumber NVARCHAR(100) NULL, isActive BIT NOT NULL CONSTRAINT ServiceProviders_active_df DEFAULT 1
);
IF OBJECT_ID('dbo.WorkOrders','U') IS NULL CREATE TABLE dbo.WorkOrders(
 id INT IDENTITY(1,1) NOT NULL CONSTRAINT WorkOrders_pkey PRIMARY KEY, vehicleId INT NOT NULL, repairRequestId INT NULL, providerId INT NULL, assignedMaintenanceEmployeeId INT NOT NULL, scheduledStart DATETIME2 NOT NULL, scheduledEnd DATETIME2 NOT NULL, actualStart DATETIME2 NULL, actualEnd DATETIME2 NULL, status NVARCHAR(30) NOT NULL CONSTRAINT WorkOrders_status_df DEFAULT 'Draft', diagnosis NVARCHAR(2000) NULL, laborCost DECIMAL(10,2) NOT NULL CONSTRAINT WorkOrders_labor_df DEFAULT 0, fitnessDecision NVARCHAR(20) NULL, version BIGINT NOT NULL CONSTRAINT WorkOrders_version_df DEFAULT 1, createdAt DATETIME2 NOT NULL CONSTRAINT WorkOrders_createdAt_df DEFAULT SYSUTCDATETIME(), updatedAt DATETIME2 NOT NULL CONSTRAINT WorkOrders_updatedAt_df DEFAULT SYSUTCDATETIME()
);
IF OBJECT_ID('dbo.Inspections','U') IS NULL CREATE TABLE dbo.Inspections(
 id INT IDENTITY(1,1) NOT NULL CONSTRAINT Inspections_pkey PRIMARY KEY, vehicleId INT NOT NULL, bookingId INT NULL, workOrderId INT NULL, inspectionType NVARCHAR(30) NOT NULL, inspectorEmployeeId INT NOT NULL, odometer INT NULL, fuelLevel NVARCHAR(20) NULL, conditionResult NVARCHAR(20) NOT NULL, notes NVARCHAR(2000) NULL, inspectedAt DATETIME2 NOT NULL CONSTRAINT Inspections_inspectedAt_df DEFAULT SYSUTCDATETIME()
);
IF OBJECT_ID('dbo.Parts','U') IS NULL CREATE TABLE dbo.Parts(
 id INT IDENTITY(1,1) NOT NULL CONSTRAINT Parts_pkey PRIMARY KEY, sku NVARCHAR(50) NOT NULL, name NVARCHAR(200) NOT NULL, unit NVARCHAR(30) NOT NULL, currentReferenceCost DECIMAL(10,2) NULL, isActive BIT NOT NULL CONSTRAINT Parts_active_df DEFAULT 1, CONSTRAINT Parts_sku_key UNIQUE(sku)
);
IF OBJECT_ID('dbo.WorkOrderParts','U') IS NULL CREATE TABLE dbo.WorkOrderParts(
 workOrderId INT NOT NULL, partId INT NOT NULL, quantityUsed DECIMAL(10,2) NOT NULL, unitCostSnapshot DECIMAL(10,2) NOT NULL, CONSTRAINT WorkOrderParts_pkey PRIMARY KEY(workOrderId,partId)
);

-- Foreign keys, checks and indexes.
IF NOT EXISTS(SELECT 1 FROM sys.foreign_keys WHERE name='Users_customerId_fkey') EXEC(N'ALTER TABLE dbo.Users ADD CONSTRAINT Users_customerId_fkey FOREIGN KEY(customerId) REFERENCES dbo.Customers(id)');
IF NOT EXISTS(SELECT 1 FROM sys.foreign_keys WHERE name='Customers_verifiedBy_fkey') EXEC(N'ALTER TABLE dbo.Customers ADD CONSTRAINT Customers_verifiedBy_fkey FOREIGN KEY(verifiedByEmployeeId) REFERENCES dbo.Employees(id)');
IF NOT EXISTS(SELECT 1 FROM sys.foreign_keys WHERE name='Vehicles_fitnessClearedBy_fkey') EXEC(N'ALTER TABLE dbo.Vehicles ADD CONSTRAINT Vehicles_fitnessClearedBy_fkey FOREIGN KEY(fitnessClearedByEmployeeId) REFERENCES dbo.Employees(id)');
IF NOT EXISTS(SELECT 1 FROM sys.foreign_keys WHERE name='Bookings_approvedBy_fkey') EXEC(N'ALTER TABLE dbo.Bookings ADD CONSTRAINT Bookings_approvedBy_fkey FOREIGN KEY(approvedByEmployeeId) REFERENCES dbo.Employees(id)');
IF NOT EXISTS(SELECT 1 FROM sys.foreign_keys WHERE name='Bookings_pickupBranch_fkey') EXEC(N'ALTER TABLE dbo.Bookings ADD CONSTRAINT Bookings_pickupBranch_fkey FOREIGN KEY(pickupBranchId) REFERENCES dbo.Branches(id)');
IF NOT EXISTS(SELECT 1 FROM sys.foreign_keys WHERE name='Bookings_returnBranch_fkey') EXEC(N'ALTER TABLE dbo.Bookings ADD CONSTRAINT Bookings_returnBranch_fkey FOREIGN KEY(returnBranchId) REFERENCES dbo.Branches(id)');
IF NOT EXISTS(SELECT 1 FROM sys.foreign_keys WHERE name='Notifications_user_fkey') EXEC(N'ALTER TABLE dbo.Notifications ADD CONSTRAINT Notifications_user_fkey FOREIGN KEY(userId) REFERENCES dbo.Users(id)');
IF NOT EXISTS(SELECT 1 FROM sys.foreign_keys WHERE name='Notifications_booking_fkey') EXEC(N'ALTER TABLE dbo.Notifications ADD CONSTRAINT Notifications_booking_fkey FOREIGN KEY(bookingId) REFERENCES dbo.Bookings(id)');
IF NOT EXISTS(SELECT 1 FROM sys.foreign_keys WHERE name='BookingLogs_user_fkey') ALTER TABLE dbo.BookingLogs ADD CONSTRAINT BookingLogs_user_fkey FOREIGN KEY(userId) REFERENCES dbo.Users(id);

DECLARE @fk NVARCHAR(MAX)=N'';
SELECT @fk=@fk+N'ALTER TABLE dbo.'+QUOTENAME(t)+N' ADD CONSTRAINT '+QUOTENAME(n)+N' FOREIGN KEY('+QUOTENAME(c)+N') REFERENCES dbo.'+QUOTENAME(rt)+N'('+QUOTENAME(rc)+N');' FROM (VALUES
('PolicySettings','PolicySettings_updatedBy_fkey','updatedByEmployeeId','Employees','id'),('AuditLogs','AuditLogs_user_fkey','userId','Users','id'),('DriverProfiles','DriverProfiles_employee_fkey','employeeId','Employees','id'),('DriverAssignments','DriverAssignments_booking_fkey','bookingId','Bookings','id'),('DriverAssignments','DriverAssignments_driver_fkey','driverEmployeeId','Employees','id'),('DriverAssignments','DriverAssignments_assignedBy_fkey','assignedByEmployeeId','Employees','id'),('DriverUnavailability','DriverUnavailability_driver_fkey','driverEmployeeId','Employees','id'),('CancellationRequests','CancellationRequests_booking_fkey','bookingId','Bookings','id'),('CancellationRequests','CancellationRequests_user_fkey','requestedByUserId','Users','id'),('PaymentTransactions','PaymentTransactions_payment_fkey','paymentId','Payments','id'),('Feedback','Feedback_booking_fkey','bookingId','Bookings','id'),('Incidents','Incidents_booking_fkey','bookingId','Bookings','id'),('RepairRequests','RepairRequests_vehicle_fkey','vehicleId','Vehicles','id'),('RepairRequests','RepairRequests_booking_fkey','bookingId','Bookings','id'),('WorkOrders','WorkOrders_vehicle_fkey','vehicleId','Vehicles','id'),('WorkOrders','WorkOrders_provider_fkey','providerId','ServiceProviders','id'),('Inspections','Inspections_vehicle_fkey','vehicleId','Vehicles','id'),('Inspections','Inspections_booking_fkey','bookingId','Bookings','id'),('WorkOrderParts','WorkOrderParts_workOrder_fkey','workOrderId','WorkOrders','id'),('WorkOrderParts','WorkOrderParts_part_fkey','partId','Parts','id'))v(t,n,c,rt,rc) WHERE NOT EXISTS(SELECT 1 FROM sys.foreign_keys WHERE name=v.n); EXEC sp_executesql @fk;

IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name='Users_customerId_unique') EXEC(N'CREATE UNIQUE INDEX Users_customerId_unique ON dbo.Users(customerId) WHERE customerId IS NOT NULL');
IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name='Customers_licenseNumber_unique') EXEC(N'CREATE UNIQUE INDEX Customers_licenseNumber_unique ON dbo.Customers(licenseNumber) WHERE licenseNumber IS NOT NULL AND licenseNumber<>''''');
IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name='PaymentTransactions_receipt_unique') CREATE UNIQUE INDEX PaymentTransactions_receipt_unique ON dbo.PaymentTransactions(receiptNumber) WHERE receiptNumber IS NOT NULL;
IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name='PaymentTransactions_idempotency_unique') CREATE UNIQUE INDEX PaymentTransactions_idempotency_unique ON dbo.PaymentTransactions(idempotencyKey);
IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name='CancellationRequests_pending_unique') CREATE UNIQUE INDEX CancellationRequests_pending_unique ON dbo.CancellationRequests(bookingId) WHERE status='Pending';
IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name='DriverAssignments_current_booking_unique') CREATE UNIQUE INDEX DriverAssignments_current_booking_unique ON dbo.DriverAssignments(bookingId) WHERE status IN('Proposed','Accepted','InProgress','Interrupted');
IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name='Notifications_dedupe_unique') EXEC(N'CREATE UNIQUE INDEX Notifications_dedupe_unique ON dbo.Notifications(deduplicationKey) WHERE deduplicationKey IS NOT NULL');
IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name='Bookings_schedule_idx') EXEC(N'CREATE INDEX Bookings_schedule_idx ON dbo.Bookings(vehicleId,status,startDate,endDate)');
IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name='DriverAssignments_schedule_idx') CREATE INDEX DriverAssignments_schedule_idx ON dbo.DriverAssignments(driverEmployeeId,status,plannedStart,plannedEnd);
IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name='WorkOrders_schedule_idx') CREATE INDEX WorkOrders_schedule_idx ON dbo.WorkOrders(vehicleId,status,scheduledStart,scheduledEnd);
IF NOT EXISTS(SELECT 1 FROM sys.indexes WHERE name='Notifications_user_read_idx') EXEC(N'CREATE INDEX Notifications_user_read_idx ON dbo.Notifications(userId,isRead,createdAt)');

IF NOT EXISTS(SELECT 1 FROM sys.check_constraints WHERE name='CK_DriverAssignments_Dates') ALTER TABLE dbo.DriverAssignments ADD CONSTRAINT CK_DriverAssignments_Dates CHECK(plannedEnd>plannedStart AND (endMileage IS NULL OR startMileage IS NULL OR endMileage>=startMileage));
IF NOT EXISTS(SELECT 1 FROM sys.check_constraints WHERE name='CK_DriverUnavailability_Dates') ALTER TABLE dbo.DriverUnavailability ADD CONSTRAINT CK_DriverUnavailability_Dates CHECK(endAt>startAt);
IF NOT EXISTS(SELECT 1 FROM sys.check_constraints WHERE name='CK_PaymentTransactions_Amount') ALTER TABLE dbo.PaymentTransactions ADD CONSTRAINT CK_PaymentTransactions_Amount CHECK(amount>0);
IF NOT EXISTS(SELECT 1 FROM sys.check_constraints WHERE name='CK_WorkOrders_Dates') ALTER TABLE dbo.WorkOrders ADD CONSTRAINT CK_WorkOrders_Dates CHECK(scheduledEnd>scheduledStart AND laborCost>=0);
IF NOT EXISTS(SELECT 1 FROM sys.check_constraints WHERE name='CK_WorkOrderParts_Values') ALTER TABLE dbo.WorkOrderParts ADD CONSTRAINT CK_WorkOrderParts_Values CHECK(quantityUsed>0 AND unitCostSnapshot>=0);
IF NOT EXISTS(SELECT 1 FROM sys.check_constraints WHERE name='CK_Feedback_Ratings') ALTER TABLE dbo.Feedback ADD CONSTRAINT CK_Feedback_Ratings CHECK(vehicleRating BETWEEN 1 AND 5 AND (driverRating IS NULL OR driverRating BETWEEN 1 AND 5));

-- Policy source. Existing bookings intentionally retain NULL snapshots because their historical policy is unknown.
MERGE dbo.PolicySettings AS t USING (VALUES
('late_fee_rate',CAST(0.5000 AS DECIMAL(18,4)),NULL,'50% of daily rate per started overdue day'),
('advance_payment_rate',1.0000,NULL,'100% rental charges before checkout'),
('security_deposit_rate',0.2000,NULL,'Refundable deposit liability'),
('cancellation_free_hours',24.0000,NULL,'Free cancellation cutoff'),
('late_cancellation_rate',0.1000,NULL,'Late cancellation charge rate'),
('driver_surcharge_per_day',2000.0000,NULL,'PKR per rental day'),
('overdue_repeat_hours',24.0000,NULL,'Repeat notification interval'),
('currency',NULL,'PKR','Currency code'))s([key],decimalValue,stringValue,description)
ON t.[key]=s.[key] WHEN MATCHED THEN UPDATE SET decimalValue=s.decimalValue,stringValue=s.stringValue,description=s.description,updatedAt=SYSUTCDATETIME() WHEN NOT MATCHED THEN INSERT([key],decimalValue,stringValue,description) VALUES(s.[key],s.decimalValue,s.stringValue,s.description);

-- Explicit legacy financial mapping: known booking charge and collected amount only; no inferred deposit activity.
EXEC(N'UPDATE p SET amountDue=b.totalAmount,refundedAmount=0,reconciledAt=SYSUTCDATETIME() FROM dbo.Payments p JOIN dbo.Bookings b ON b.id=p.bookingId WHERE p.amountDue IS NULL');
INSERT dbo.PaymentTransactions(paymentId,[type],amount,method,status,verifiedAt,createdAt,idempotencyKey)
SELECT p.id,'Charge',b.totalAmount,NULL,'Verified',p.createdAt,p.createdAt,CONCAT('legacy-charge-',p.id) FROM dbo.Payments p JOIN dbo.Bookings b ON b.id=p.bookingId WHERE b.totalAmount>0 AND NOT EXISTS(SELECT 1 FROM dbo.PaymentTransactions x WHERE x.idempotencyKey=CONCAT('legacy-charge-',p.id));
INSERT dbo.PaymentTransactions(paymentId,[type],amount,method,status,verifiedAt,createdAt,idempotencyKey)
SELECT p.id,'Payment',p.amountPaid,p.paymentMethod,'Verified',COALESCE(p.paymentDate,p.createdAt),COALESCE(p.paymentDate,p.createdAt),CONCAT('legacy-payment-',p.id) FROM dbo.Payments p WHERE p.amountPaid>0 AND NOT EXISTS(SELECT 1 FROM dbo.PaymentTransactions x WHERE x.idempotencyKey=CONCAT('legacy-payment-',p.id));

-- Exactly four target roles; legacy roles and IDs remain untouched.
MERGE dbo.Roles t USING (VALUES('Customer','Self-service renter'),('Admin','Administrative control'),('Driver','Assigned trip execution'),('Maintenance','Vehicle service operations'))s(name,description) ON t.name=s.name WHEN NOT MATCHED THEN INSERT(name,description) VALUES(s.name,s.description);
MERGE dbo.Permissions t USING (VALUES
('customer_self','Customer','Own customer records'),('admin_manage','Admin','Administrative operations'),('driver_execute','Driver','Own assigned trips'),('maintenance_execute','Maintenance','Service operations'),('view_dashboard','Shared','View permitted dashboard'),('view_vehicles','Shared','View vehicles'))s(name,module,description) ON t.name=s.name WHEN NOT MATCHED THEN INSERT(name,module,description) VALUES(s.name,s.module,s.description);
INSERT dbo.RolePermissions(roleId,permissionId) SELECT r.id,p.id FROM dbo.Roles r JOIN dbo.Permissions p ON (r.name='Customer' AND p.name IN('customer_self','view_vehicles')) OR (r.name='Admin' AND p.name IN('admin_manage','view_dashboard','view_vehicles')) OR (r.name='Driver' AND p.name IN('driver_execute','view_dashboard','view_vehicles')) OR (r.name='Maintenance' AND p.name IN('maintenance_execute','view_dashboard','view_vehicles')) WHERE NOT EXISTS(SELECT 1 FROM dbo.RolePermissions rp WHERE rp.roleId=r.id AND rp.permissionId=p.id);

COMMIT;

EXEC(N'CREATE OR ALTER TRIGGER dbo.trg_PaymentTransactions_Immutable ON dbo.PaymentTransactions AFTER UPDATE,DELETE AS BEGIN SET NOCOUNT ON; IF EXISTS(SELECT 1 FROM deleted WHERE status=''Verified'') BEGIN RAISERROR(''Verified financial transactions are immutable.'',16,1); ROLLBACK TRANSACTION; END END');

EXEC(N'CREATE OR ALTER PROCEDURE dbo.usp_CheckVehicleAvailability @StartDate DATETIME2,@EndDate DATETIME2,@Category NVARCHAR(100)=NULL,@MaxRate DECIMAL(10,2)=NULL AS BEGIN SET NOCOUNT ON; IF @EndDate<=@StartDate THROW 50004,''End date must be after start date.'',1; SELECT v.id,v.registrationNumber,v.make,v.model,v.year,v.color,v.category,v.dailyRate,v.status,v.fitnessStatus,br.name branchName,br.city FROM dbo.Vehicles v JOIN dbo.Branches br ON br.id=v.branchId WHERE v.status NOT IN(''Retired'',''OutOfService'') AND (@Category IS NULL OR v.category=@Category) AND (@MaxRate IS NULL OR v.dailyRate<=@MaxRate) AND NOT EXISTS(SELECT 1 FROM dbo.Bookings b WHERE b.vehicleId=v.id AND b.status IN(''Approved'',''DriverPending'',''ReadyForCheckout'',''CheckedOut'',''ReturnPending'',''Confirmed'',''Unconfirmed'') AND b.startDate<@EndDate AND b.endDate>@StartDate) AND NOT EXISTS(SELECT 1 FROM dbo.WorkOrders w WHERE w.vehicleId=v.id AND w.status IN(''Scheduled'',''InProgress'',''AwaitingInspection'',''Rework'') AND w.scheduledStart<@EndDate AND w.scheduledEnd>@StartDate) ORDER BY v.dailyRate; END');

EXEC(N'CREATE OR ALTER PROCEDURE dbo.usp_GenerateOverdueNotifications @AsOf DATETIME2 AS BEGIN SET NOCOUNT ON; DECLARE @eventDate DATE=CAST(@AsOf AS DATE); INSERT dbo.Notifications(title,message,type,isRead,link,createdAt,userId,bookingId,eventDate,deduplicationKey) SELECT ''Booking Overdue'',CONCAT(''Booking '',b.bookingCode,'' is overdue.''),''overdue'',0,CONCAT(''/bookings/'',b.id),SYSUTCDATETIME(),u.id,b.id,@eventDate,CONCAT(''overdue:'',b.id,'':'',CONVERT(char(10),@eventDate,23)) FROM dbo.Bookings b JOIN dbo.Customers c ON c.id=b.customerId JOIN dbo.Users u ON u.customerId=c.id WHERE b.endDate<@AsOf AND b.status IN(''CheckedOut'',''Confirmed'') AND NOT EXISTS(SELECT 1 FROM dbo.Notifications n WHERE n.deduplicationKey=CONCAT(''overdue:'',b.id,'':'',CONVERT(char(10),@eventDate,23))); END');
