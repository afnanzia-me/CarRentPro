/*
  CarRentPro master SSMS demonstration.
  Default execution is read-only. Change @RunChanges to 1 only on an approved copy
  and supply valid IDs; the demonstration transaction is rolled back intentionally.
*/
USE [CarRentalDB];
GO
SET NOCOUNT ON;
SET XACT_ABORT ON;

PRINT '1. DATABASE IDENTITY AND TABLE COUNT';
SELECT @@SERVERNAME serverName,DB_NAME() databaseName,
 (SELECT COUNT(*) FROM sys.tables WHERE is_ms_shipped=0 AND name<>'_prisma_migrations') applicationTables;

PRINT '2. ADMIN DASHBOARD AND FLEET VIEW';
EXEC dbo.usp_GetDashboardSummary;
SELECT TOP(20) * FROM dbo.vw_VehicleFleetSummary ORDER BY registrationNumber;

PRINT '3. CUSTOMER: CATALOGUE SCHEDULING AVAILABILITY';
DECLARE @Pickup datetime2=DATEADD(day,7,SYSUTCDATETIME()),@Return datetime2=DATEADD(day,10,SYSUTCDATETIME());
EXEC dbo.usp_CheckVehicleAvailability @StartDate=@Pickup,@EndDate=@Return,@Category=NULL,@MaxRate=NULL;

PRINT '4. JOIN: BOOKINGS WITH CUSTOMER, VEHICLE, BRANCH AND PAYMENT';
SELECT TOP(25) b.bookingCode,c.fullName,v.registrationNumber,pb.name pickupBranch,rb.name returnBranch,
 b.rentalMode,b.startDate,b.endDate,b.status,p.status paymentStatus
FROM dbo.Bookings b JOIN dbo.Customers c ON c.id=b.customerId JOIN dbo.Vehicles v ON v.id=b.vehicleId
LEFT JOIN dbo.Branches pb ON pb.id=b.pickupBranchId LEFT JOIN dbo.Branches rb ON rb.id=b.returnBranchId
LEFT JOIN dbo.Payments p ON p.bookingId=b.id ORDER BY b.createdAt DESC;

PRINT '5. AGGREGATION/GROUPING: VERIFIED FINANCIAL LEDGER';
SELECT pt.[type],COUNT(*) transactionCount,SUM(pt.amount) totalAmount
FROM dbo.PaymentTransactions pt WHERE pt.status='Verified' GROUP BY pt.[type] ORDER BY pt.[type];

PRINT '6. BOOKING ELIGIBILITY: FIT VEHICLES WITH NO CURRENT OR LEGACY CONFLICT';
SELECT v.id,v.registrationNumber,v.make,v.model,v.fitnessStatus
FROM dbo.Vehicles v WHERE v.fitnessStatus='Fit' AND v.status NOT IN('Retired','OutOfService')
AND NOT EXISTS(SELECT 1 FROM dbo.Bookings b WHERE b.vehicleId=v.id AND b.status IN('Requested','Approved','DriverPending','ReadyForCheckout','CheckedOut','ReturnPending','Confirmed','Unconfirmed') AND b.startDate<@Return AND b.endDate>@Pickup)
AND NOT EXISTS(SELECT 1 FROM dbo.WorkOrders w WHERE w.vehicleId=v.id AND w.status IN('Scheduled','InProgress','AwaitingInspection','Rework') AND w.scheduledStart<@Return AND w.scheduledEnd>@Pickup);

PRINT '7. DRIVER: ASSIGNMENTS, LICENCE AND LEAVE';
SELECT da.id,b.bookingCode,e.fullName driverName,dp.licenseExpiry,da.plannedStart,da.plannedEnd,da.status
FROM dbo.DriverAssignments da JOIN dbo.Bookings b ON b.id=da.bookingId
JOIN dbo.Employees e ON e.id=da.driverEmployeeId JOIN dbo.DriverProfiles dp ON dp.employeeId=e.id
WHERE da.status IN('Proposed','Accepted','InProgress') ORDER BY da.plannedStart;
SELECT e.fullName,du.startAt,du.endAt,du.[type],du.status FROM dbo.DriverUnavailability du
JOIN dbo.Employees e ON e.id=du.driverEmployeeId ORDER BY du.startAt DESC;

PRINT '8. MAINTENANCE: WORK-ORDER COST AND FITNESS';
SELECT wo.id,v.registrationNumber,wo.status,wo.fitnessDecision,wo.laborCost,
 ISNULL(SUM(wp.quantityUsed*wp.unitCostSnapshot),0) partsCost,
 wo.laborCost+ISNULL(SUM(wp.quantityUsed*wp.unitCostSnapshot),0) totalCost
FROM dbo.WorkOrders wo JOIN dbo.Vehicles v ON v.id=wo.vehicleId
LEFT JOIN dbo.WorkOrderParts wp ON wp.workOrderId=wo.id
GROUP BY wo.id,v.registrationNumber,wo.status,wo.fitnessDecision,wo.laborCost ORDER BY wo.id DESC;

PRINT '9. VIEWS, PROCEDURES AND TRIGGERS';
SELECT name,[type_desc] FROM sys.objects WHERE name IN('vw_ActiveBookings','vw_VehicleFleetSummary','usp_AllocateDriver','usp_ScheduleMaintenance','usp_RecordMaintenanceInspection','trg_PreventDoubleBooking','trg_PaymentTransactions_Immutable') ORDER BY [type_desc],name;

PRINT '10. TRANSACTION/DML DEMONSTRATION (DISABLED; ROLLBACK WHEN ENABLED)';
DECLARE @RunChanges bit=0,@BookingId int=NULL,@AdminEmployeeId int=NULL;
IF @RunChanges=1
BEGIN
  IF DB_NAME()<>'CarRentalDB_Phase1_Test' THROW 52901,'DML demonstrations are restricted to CarRentalDB_Phase1_Test.',1;
  IF @BookingId IS NULL OR @AdminEmployeeId IS NULL THROW 52900,'Supply safe demonstration IDs.',1;
  BEGIN TRY
    BEGIN TRAN;
    -- INSERT demonstration: create a disposable notification inside this transaction.
    DECLARE @DemoNotificationId int;
    INSERT dbo.Notifications(title,message,[type],isRead,createdAt,deduplicationKey)
    VALUES(N'SSMS demonstration',N'Temporary row used to demonstrate INSERT and DELETE.',N'academic',0,SYSUTCDATETIME(),CONCAT(N'academic:',NEWID()));
    SET @DemoNotificationId=SCOPE_IDENTITY();

    -- UPDATE demonstration: modify one selected test booking.
    UPDATE dbo.Bookings SET notes=CONCAT(ISNULL(notes,''),N' [SSMS transaction demo]'),processedById=@AdminEmployeeId
    WHERE id=@BookingId;
    SELECT id,bookingCode,notes,processedById FROM dbo.Bookings WHERE id=@BookingId;

    -- DELETE demonstration: remove only the disposable row created above.
    DELETE dbo.Notifications WHERE id=@DemoNotificationId AND [type]=N'academic';
    ROLLBACK; -- The academic demonstration never persists any of these DML operations.
    PRINT 'INSERT, UPDATE and DELETE demonstrations rolled back successfully.';
  END TRY BEGIN CATCH IF @@TRANCOUNT>0 ROLLBACK; THROW; END CATCH;
END
ELSE PRINT 'Record-changing demonstration skipped (@RunChanges=0).';
GO
