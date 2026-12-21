/*
  INSTALLATION / REFERENCE SCRIPT.
  This file reproduces the existing CarRentPro views, procedures, triggers and indexes.
  Do not execute it unnecessarily against the active CarRentalDB. Use it for review,
  submission, or controlled installation/recovery after an approved backup.
*/
USE [CarRentalDB];
GO
SET NOCOUNT ON;
SET XACT_ABORT ON;
GO

/* Existing views, procedures and triggers extracted read-only from CarRentalDB. */

-- VIEW: vw_ActiveBookings
-- =============================================
-- SQL VIEWS
-- =============================================

CREATE OR ALTER VIEW vw_ActiveBookings AS
SELECT
  b.id, b.bookingCode, b.startDate, b.endDate, b.totalDays,
  b.totalAmount, b.status, b.createdAt,
  c.fullName AS customerName, c.phone AS customerPhone, c.cnic,
  v.make + ' ' + v.model AS vehicleName, v.registrationNumber, v.category, v.dailyRate,
  br.name AS branchName, br.city,
  e.fullName AS processedByName,
  p.status AS paymentStatus, p.paymentMethod, p.amountPaid
FROM Bookings b
INNER JOIN Customers c  ON c.id = b.customerId
INNER JOIN Vehicles  v  ON v.id = b.vehicleId
INNER JOIN Branches  br ON br.id = v.branchId
INNER JOIN Employees e  ON e.id = b.processedById
LEFT  JOIN Payments  p  ON p.bookingId = b.id
WHERE b.status IN ('Confirmed','Unconfirmed');
GO

-- VIEW: vw_VehicleFleetSummary
CREATE OR ALTER VIEW vw_VehicleFleetSummary AS
SELECT
  v.id, v.registrationNumber, v.make, v.model, v.year,
  v.color, v.category, v.dailyRate, v.status,
  br.name AS branchName, br.city,
  (SELECT COUNT(*) FROM Bookings WHERE vehicleId = v.id) AS totalBookings,
  (SELECT COUNT(*) FROM Bookings WHERE vehicleId = v.id AND status='Completed') AS completedRentals,
  (SELECT ISNULL(SUM(totalAmount),0) FROM Bookings WHERE vehicleId = v.id AND status='Completed') AS totalRevenue,
  (SELECT TOP 1 scheduledDate FROM MaintenanceRecords WHERE vehicleId=v.id AND status='Scheduled' ORDER BY scheduledDate) AS nextMaintenance
FROM Vehicles v
INNER JOIN Branches br ON br.id = v.branchId;
GO

-- SQL_STORED_PROCEDURE: usp_AllocateDriver
CREATE OR ALTER PROCEDURE dbo.usp_AllocateDriver @BookingId INT,@DriverEmployeeId INT,@AssignedByEmployeeId INT AS BEGIN SET NOCOUNT ON; SET XACT_ABORT ON; SET TRANSACTION ISOLATION LEVEL SERIALIZABLE; BEGIN TRAN; DECLARE @s DATETIME2,@e DATETIME2,@lock INT,@resource NVARCHAR(100); SELECT @s=startDate,@e=endDate FROM dbo.Bookings WITH(UPDLOCK,HOLDLOCK) WHERE id=@BookingId; IF @s IS NULL THROW 51010,'Booking not found.',1; IF NOT EXISTS(SELECT 1 FROM dbo.DriverProfiles p JOIN dbo.Employees e ON e.id=p.employeeId WHERE p.employeeId=@DriverEmployeeId AND e.isActive=1 AND p.availabilityStatus='Available' AND p.licenseExpiry>=CAST(@e AS DATE)) THROW 51013,'Driver is inactive, unavailable, or licence expires before trip completion.',1; SET @resource=CONCAT('Driver:',@DriverEmployeeId); EXEC @lock=sp_getapplock @Resource=@resource,@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=5000; IF @lock<0 THROW 51011,'Driver schedule is busy.',1; IF EXISTS(SELECT 1 FROM dbo.DriverAssignments WITH(UPDLOCK,HOLDLOCK) WHERE driverEmployeeId=@DriverEmployeeId AND status IN('Proposed','Accepted','InProgress','Interrupted') AND plannedStart<@e AND plannedEnd>@s) OR EXISTS(SELECT 1 FROM dbo.DriverUnavailability WITH(UPDLOCK,HOLDLOCK) WHERE driverEmployeeId=@DriverEmployeeId AND status='Approved' AND startAt<@e AND endAt>@s) THROW 51012,'Driver is unavailable.',1; UPDATE dbo.DriverAssignments SET status='Cancelled',updatedAt=SYSUTCDATETIME() WHERE bookingId=@BookingId AND status IN('Proposed','Accepted'); INSERT dbo.DriverAssignments(bookingId,driverEmployeeId,assignedByEmployeeId,plannedStart,plannedEnd,status) VALUES(@BookingId,@DriverEmployeeId,@AssignedByEmployeeId,@s,@e,'Proposed'); UPDATE dbo.Bookings SET status='DriverPending',version=version+1 WHERE id=@BookingId; COMMIT; END
GO

-- SQL_STORED_PROCEDURE: usp_CalculateCancellationCharge
CREATE OR ALTER PROCEDURE dbo.usp_CalculateCancellationCharge @BookingId INT,@AsOf DATETIME2,@ReviewedLegacyCharge DECIMAL(10,2)=NULL AS BEGIN SET NOCOUNT ON; DECLARE @pickup DATETIME2,@agreed DECIMAL(10,2),@hours INT,@freeHours INT,@rate DECIMAL(6,4),@charge DECIMAL(10,2); SELECT @pickup=startDate,@agreed=totalAmount,@freeHours=cancellationFreeHoursSnapshot,@rate=lateCancellationRateSnapshot FROM dbo.Bookings WHERE id=@BookingId; IF @pickup IS NULL THROW 51140,'Booking not found.',1; IF @freeHours IS NULL OR @rate IS NULL BEGIN IF @ReviewedLegacyCharge IS NULL THROW 51141,'Legacy booking requires an explicit reviewed cancellation adjustment.',1; SET @charge=ROUND(@ReviewedLegacyCharge,2); END ELSE BEGIN SET @hours=DATEDIFF(MINUTE,@AsOf,@pickup)/60; SET @charge=CASE WHEN @hours>=@freeHours THEN 0 ELSE ROUND(@agreed*@rate,2) END; END; SELECT @charge cancellationCharge,@freeHours freeHoursSnapshot,@rate cancellationRateSnapshot; END
GO

-- SQL_STORED_PROCEDURE: usp_CheckVehicleAvailability
CREATE OR ALTER PROCEDURE dbo.usp_CheckVehicleAvailability @StartDate DATETIME2,@EndDate DATETIME2,@Category NVARCHAR(100)=NULL,@MaxRate DECIMAL(10,2)=NULL AS BEGIN SET NOCOUNT ON; IF @EndDate<=@StartDate THROW 50004,'End date must be after start date.',1; SELECT v.id,v.registrationNumber,v.make,v.model,v.year,v.color,v.category,v.dailyRate,v.status,v.fitnessStatus,br.name branchName,br.city FROM dbo.Vehicles v JOIN dbo.Branches br ON br.id=v.branchId WHERE v.status NOT IN('Retired','OutOfService') AND v.fitnessStatus<>'Unfit' AND (@Category IS NULL OR v.category=@Category) AND (@MaxRate IS NULL OR v.dailyRate<=@MaxRate) AND NOT EXISTS(SELECT 1 FROM dbo.Bookings b WHERE b.vehicleId=v.id AND b.status IN('Requested','Approved','DriverPending','ReadyForCheckout','CheckedOut','ReturnPending','Confirmed','Unconfirmed') AND b.startDate<@EndDate AND b.endDate>@StartDate) AND NOT EXISTS(SELECT 1 FROM dbo.WorkOrders w WHERE w.vehicleId=v.id AND w.status IN('Scheduled','InProgress','AwaitingInspection','Rework') AND w.scheduledStart<@EndDate AND w.scheduledEnd>@StartDate) ORDER BY v.dailyRate; END
GO

-- SQL_STORED_PROCEDURE: usp_CreateBooking
-- =============================================
-- SP 1: Create Booking with full validation
-- =============================================
CREATE OR ALTER PROCEDURE usp_CreateBooking
  @CustomerId     INT,
  @VehicleId      INT,
  @StartDate      DATE,
  @EndDate        DATE,
  @ProcessedById  INT,
  @PaymentMethod  NVARCHAR(20),
  @Notes          NVARCHAR(500) = NULL,
  @BookingCode    NVARCHAR(20) OUTPUT,
  @TotalAmount    DECIMAL(10,2) OUTPUT
AS
BEGIN
  SET NOCOUNT ON;
  BEGIN TRY
    BEGIN TRANSACTION;

    -- Validate vehicle exists and is available
    DECLARE @VehicleStatus NVARCHAR(30), @DailyRate DECIMAL(10,2);
    SELECT @VehicleStatus = status, @DailyRate = dailyRate
    FROM Vehicles WHERE id = @VehicleId;

    IF @VehicleStatus IS NULL
      THROW 50001, 'Vehicle not found.', 1;

    IF @VehicleStatus != 'Available'
      THROW 50002, 'Vehicle is not available for booking.', 1;

    -- Check no overlapping confirmed booking
    IF EXISTS (
      SELECT 1 FROM Bookings
      WHERE vehicleId = @VehicleId
        AND status IN ('Confirmed','Unconfirmed')
        AND NOT (@EndDate <= startDate OR @StartDate >= endDate)
    )
      THROW 50003, 'Vehicle already booked for these dates.', 1;

    -- Validate dates
    IF @StartDate >= @EndDate
      THROW 50004, 'End date must be after start date.', 1;

    -- Calculate totals
    DECLARE @TotalDays INT = DATEDIFF(DAY, @StartDate, @EndDate);
    SET @TotalAmount = @TotalDays * @DailyRate;

    -- Generate booking code
    DECLARE @NextId INT;
    SELECT @NextId = ISNULL(MAX(id), 0) + 1 FROM Bookings;
    SET @BookingCode = '#BOK-' + RIGHT('0000' + CAST(@NextId AS NVARCHAR), 4);

    -- Insert booking
    INSERT INTO Bookings (bookingCode, customerId, vehicleId, startDate, endDate, totalDays, totalAmount, status, processedById, notes, createdAt, updatedAt)
    VALUES (@BookingCode, @CustomerId, @VehicleId, @StartDate, @EndDate, @TotalDays, @TotalAmount, 'Unconfirmed', @ProcessedById, @Notes, GETDATE(), GETDATE());

    DECLARE @BookingId INT = SCOPE_IDENTITY();

    -- Insert payment record (unpaid)
    INSERT INTO Payments (bookingId, amountPaid, paymentMethod, status, receivedById, createdAt)
    VALUES (@BookingId, 0, @PaymentMethod, 'Unpaid', @ProcessedById, GETDATE());

    -- Update vehicle status
    UPDATE Vehicles SET status = 'Rented', updatedAt = GETDATE() WHERE id = @VehicleId;

    -- Insert notification
    INSERT INTO Notifications (title, message, type, isRead, createdAt)
    VALUES ('New Booking Created', 'Booking ' + @BookingCode + ' has been created.', 'booking', 0, GETDATE());

    COMMIT TRANSACTION;
  END TRY
  BEGIN CATCH
    ROLLBACK TRANSACTION;
    THROW;
  END CATCH
END;
GO

-- SQL_STORED_PROCEDURE: usp_GenerateOverdueNotifications
CREATE OR ALTER PROCEDURE dbo.usp_GenerateOverdueNotifications @AsOf DATETIME2 AS BEGIN SET NOCOUNT ON; SET XACT_ABORT ON; BEGIN TRAN; DECLARE @lock INT; EXEC @lock=sp_getapplock @Resource='OverdueNotifications',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=5000; IF @lock<0 THROW 51120,'Overdue notification generator is busy.',1; INSERT dbo.Notifications(title,message,type,isRead,link,createdAt,userId,bookingId,eventDate,deduplicationKey) SELECT 'Booking Overdue',CONCAT('Booking ',b.bookingCode,' is overdue.'),'overdue',0,CONCAT('/bookings/',b.id),@AsOf,u.id,b.id,CAST(@AsOf AS DATE),CONCAT('overdue:',b.id,':',DATEDIFF_BIG(SECOND,b.endDate,@AsOf)/86400) FROM dbo.Bookings b JOIN dbo.Customers c ON c.id=b.customerId JOIN dbo.Users u ON u.customerId=c.id WHERE b.endDate<@AsOf AND b.status IN('CheckedOut','Confirmed') AND NOT EXISTS(SELECT 1 FROM dbo.Notifications n WHERE n.deduplicationKey=CONCAT('overdue:',b.id,':',DATEDIFF_BIG(SECOND,b.endDate,@AsOf)/86400)); UPDATE future SET resolutionRequiredAt=COALESCE(future.resolutionRequiredAt,@AsOf),resolutionReason=COALESCE(future.resolutionReason,CONCAT('Vehicle remains overdue on booking ',overdue.bookingCode)) FROM dbo.Bookings future JOIN dbo.Bookings overdue ON overdue.vehicleId=future.vehicleId AND overdue.id<>future.id WHERE overdue.endDate<@AsOf AND overdue.status IN('CheckedOut','Confirmed') AND future.startDate>@AsOf AND future.status IN('Requested','Approved','DriverPending','ReadyForCheckout','Confirmed','Unconfirmed'); COMMIT; END
GO

-- SQL_STORED_PROCEDURE: usp_GetDashboardSummary
-- =============================================
-- SP 4: Dashboard Summary (all 6 tiles in 1 call)
-- =============================================
CREATE OR ALTER PROCEDURE usp_GetDashboardSummary
AS
BEGIN
  SET NOCOUNT ON;
  SELECT
    (SELECT COUNT(*) FROM Customers)                                    AS TotalClients,
    (SELECT COUNT(*) FROM Bookings)                                     AS TotalBookings,
    (SELECT COUNT(*) FROM Vehicles)                                     AS TotalVehicles,
    (SELECT COUNT(*) FROM Vehicles WHERE status = 'Available')          AS AvailableVehicles,
    (SELECT COUNT(*) FROM Bookings WHERE status = 'Cancelled')          AS CancelledBookings,
    (SELECT COUNT(*) FROM Bookings WHERE status = 'Unconfirmed')        AS UnconfirmedReservations,
    (SELECT ISNULL(SUM(amountPaid),0) FROM Payments WHERE status='Paid') AS TotalIncome,
    (SELECT ISNULL(SUM(amount),0) FROM Expenses)                        AS TotalExpense,
    (SELECT ISNULL(SUM(totalAmount),0) FROM Bookings)                   AS TotalCartValue,
    (SELECT COUNT(*) FROM Vehicles WHERE status = 'Rented')             AS RentedVehicles,
    (SELECT COUNT(*) FROM Bookings
     WHERE status = 'Completed'
       AND MONTH(createdAt) = MONTH(GETDATE())
       AND YEAR(createdAt)  = YEAR(GETDATE()))                          AS CompletedThisMonth;
END;
GO

-- SQL_STORED_PROCEDURE: usp_GetFinancialKPIs
-- =============================================
-- SP 7: Financial KPIs with date range
-- =============================================
CREATE OR ALTER PROCEDURE usp_GetFinancialKPIs
  @FromDate DATE,
  @ToDate   DATE
AS
BEGIN
  SET NOCOUNT ON;
  SELECT
    ISNULL(SUM(CASE WHEN p.status='Paid' THEN p.amountPaid ELSE 0 END), 0)    AS TotalIncome,
    (SELECT ISNULL(SUM(amount),0) FROM Expenses WHERE CAST(expenseDate AS DATE) BETWEEN @FromDate AND @ToDate) AS TotalExpense,
    ISNULL(SUM(CASE WHEN p.status='Paid' THEN p.amountPaid ELSE 0 END), 0)
      - (SELECT ISNULL(SUM(amount),0) FROM Expenses WHERE CAST(expenseDate AS DATE) BETWEEN @FromDate AND @ToDate) AS NetRevenue,
    COUNT(b.id)                                                                 AS TotalBookings,
    ISNULL(SUM(b.totalAmount), 0)                                               AS TotalCartValue,
    CASE WHEN COUNT(b.id) > 0
      THEN CAST(SUM(CASE WHEN b.status='Completed' THEN 1.0 ELSE 0 END) / COUNT(b.id) * 100 AS DECIMAL(5,2))
      ELSE 0 END                                                                AS ConversionRate
  FROM Bookings b
  LEFT JOIN Payments p ON p.bookingId = b.id
  WHERE CAST(b.createdAt AS DATE) BETWEEN @FromDate AND @ToDate;
END;
GO

-- SQL_STORED_PROCEDURE: usp_GetMonthlyCollectionReport
-- =============================================
-- SP 5: Monthly Collection Report (matches Nizi screenshot exactly)
-- =============================================
CREATE OR ALTER PROCEDURE usp_GetMonthlyCollectionReport
  @Month INT,
  @Year  INT,
  @BranchId INT = NULL
AS
BEGIN
  SET NOCOUNT ON;
  SELECT
    b.bookingCode                                        AS [Booking ID],
    c.fullName                                           AS [Customer Name],
    v.make + ' ' + v.model + ' (' + v.registrationNumber + ')' AS [Vehicle],
    c.phone                                              AS [Contact],
    p.paymentMethod                                      AS [Payment Method],
    FORMAT(b.totalAmount, 'N0')                          AS [Rent (PKR)],
    CONVERT(NVARCHAR, b.startDate, 106)                  AS [Rent Date],
    p.status                                             AS [Payment Status],
    b.status                                             AS [Booking Status],
    br.name                                              AS [Branch]
  FROM Bookings b
  INNER JOIN Customers c  ON c.id = b.customerId
  INNER JOIN Vehicles  v  ON v.id = b.vehicleId
  INNER JOIN Branches  br ON br.id = v.branchId
  LEFT  JOIN Payments  p  ON p.bookingId = b.id
  WHERE MONTH(b.createdAt) = @Month
    AND YEAR(b.createdAt)  = @Year
    AND (@BranchId IS NULL OR br.id = @BranchId)
  ORDER BY b.createdAt DESC;
END;
GO

-- SQL_STORED_PROCEDURE: usp_GetMonthlyRevenue
-- =============================================
-- SP 8: Monthly Revenue (last 6 months chart)
-- =============================================
CREATE OR ALTER PROCEDURE usp_GetMonthlyRevenue
AS
BEGIN
  SET NOCOUNT ON;
  SELECT
    YEAR(b.createdAt)         AS [Year],
    MONTH(b.createdAt)        AS [Month],
    DATENAME(MONTH,b.createdAt) AS [MonthName],
    ISNULL(SUM(CASE WHEN p.status='Paid' THEN p.amountPaid ELSE 0 END),0) AS Income,
    (SELECT ISNULL(SUM(e.amount),0) FROM Expenses e
     WHERE MONTH(e.expenseDate)=MONTH(b.createdAt)
       AND YEAR(e.expenseDate)=YEAR(b.createdAt))                          AS Expense
  FROM Bookings b
  LEFT JOIN Payments p ON p.bookingId = b.id
  WHERE b.createdAt >= DATEADD(MONTH, -6, GETDATE())
  GROUP BY YEAR(b.createdAt), MONTH(b.createdAt), DATENAME(MONTH,b.createdAt)
  ORDER BY [Year], [Month];
END;
GO

-- SQL_STORED_PROCEDURE: usp_GetOverdueRentals
-- =============================================
-- SP 6: Get Overdue Rentals
-- =============================================
CREATE OR ALTER PROCEDURE usp_GetOverdueRentals
AS
BEGIN
  SET NOCOUNT ON;
  SELECT
    b.bookingCode,
    c.fullName       AS customerName,
    c.phone          AS customerPhone,
    v.make + ' ' + v.model AS vehicle,
    v.registrationNumber,
    CAST(b.endDate AS DATE) AS endDate,
    DATEDIFF(DAY, b.endDate, GETDATE()) AS daysOverdue,
    b.totalAmount,
    p.status AS paymentStatus
  FROM Bookings b
  INNER JOIN Customers c ON c.id = b.customerId
  INNER JOIN Vehicles  v ON v.id = b.vehicleId
  LEFT  JOIN Payments  p ON p.bookingId = b.id
  WHERE b.endDate < GETDATE()
    AND b.status NOT IN ('Completed','Cancelled')
  ORDER BY daysOverdue DESC;
END;
GO

-- SQL_STORED_PROCEDURE: usp_PostFinancialTransaction
CREATE OR ALTER PROCEDURE dbo.usp_PostFinancialTransaction @PaymentId INT,@Type NVARCHAR(30),@Amount DECIMAL(10,2),@IdempotencyKey NVARCHAR(100),@SubmittedByUserId INT=NULL,@VerifiedByEmployeeId INT=NULL,@ParentTransactionId BIGINT=NULL,@Method NVARCHAR(30)=NULL,@ExternalReference NVARCHAR(200)=NULL AS BEGIN SET NOCOUNT ON; SET XACT_ABORT ON; SET TRANSACTION ISOLATION LEVEL SERIALIZABLE; BEGIN TRAN; DECLARE @lock INT,@resource NVARCHAR(100),@existing BIGINT,@availableDeposit DECIMAL(10,2),@parentAmount DECIMAL(10,2),@already DECIMAL(10,2),@parentType NVARCHAR(30),@parentRef NVARCHAR(200); SET @resource=CONCAT('Payment:',@PaymentId); EXEC @lock=sp_getapplock @Resource=@resource,@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=5000; IF @lock<0 THROW 51110,'Payment ledger is busy.',1; SELECT @existing=id FROM dbo.PaymentTransactions WHERE idempotencyKey=@IdempotencyKey; IF @existing IS NOT NULL BEGIN COMMIT; SELECT @existing id,CAST(1 AS BIT) idempotentReplay; RETURN; END; IF @Amount<=0 THROW 51111,'Amount must be positive.',1; IF @Type IN('Refund','DepositDeduction') BEGIN SELECT @parentAmount=amount,@parentType=type,@parentRef=externalReference FROM dbo.PaymentTransactions WHERE id=@ParentTransactionId AND paymentId=@PaymentId AND status='Verified'; IF @Type='Refund' AND @parentType<>'Payment' THROW 51112,'Refund parent must be a verified payment.',1; IF @Type='DepositDeduction' AND (@parentType<>'Charge' OR (ISNULL(@parentRef,'') NOT LIKE 'damage:%' AND ISNULL(@parentRef,'') NOT LIKE 'late:%')) THROW 51113,'Deposit deduction must settle a verified damage or late charge.',1; SELECT @already=ISNULL(SUM(amount),0) FROM dbo.PaymentTransactions WHERE parentTransactionId=@ParentTransactionId AND type=@Type AND status='Verified'; IF @already+@Amount>@parentAmount THROW 51114,'Linked transaction exceeds parent amount.',1; END; SELECT @availableDeposit=ISNULL(SUM(CASE WHEN type='DepositCollection' THEN amount WHEN type IN('DepositDeduction','DepositRefund') THEN -amount ELSE 0 END),0) FROM dbo.PaymentTransactions WHERE paymentId=@PaymentId AND status='Verified'; IF @Type IN('DepositDeduction','DepositRefund') AND @Amount>@availableDeposit THROW 51115,'Amount exceeds available deposit liability.',1; INSERT dbo.PaymentTransactions(paymentId,parentTransactionId,type,amount,method,externalReference,status,submittedByUserId,verifiedByEmployeeId,verifiedAt,idempotencyKey) VALUES(@PaymentId,@ParentTransactionId,@Type,@Amount,@Method,@ExternalReference,'Verified',@SubmittedByUserId,@VerifiedByEmployeeId,SYSUTCDATETIME(),@IdempotencyKey); DECLARE @id BIGINT=SCOPE_IDENTITY(); EXEC dbo.usp_ReconcilePayment @PaymentId; COMMIT; SELECT @id id,CAST(0 AS BIT) idempotentReplay; END
GO

-- SQL_STORED_PROCEDURE: usp_ProcessReturn
-- =============================================
-- SP 2: Process Return with late fee calculation
-- =============================================
CREATE OR ALTER PROCEDURE usp_ProcessReturn
  @BookingId         INT,
  @ActualReturnDate  DATE,
  @VehicleCondition  NVARCHAR(30),
  @ProcessedById     INT,
  @Notes             NVARCHAR(500) = NULL,
  @LateFee           DECIMAL(10,2) OUTPUT,
  @LateDays          INT OUTPUT
AS
BEGIN
  SET NOCOUNT ON;
  BEGIN TRY
    BEGIN TRANSACTION;

    -- Get booking details
    DECLARE @EndDate DATE, @VehicleId INT, @DailyRate DECIMAL(10,2), @BookingStatus NVARCHAR(20);
    SELECT @EndDate = CAST(endDate AS DATE), @VehicleId = vehicleId, @BookingStatus = status
    FROM Bookings WHERE id = @BookingId;

    IF @BookingStatus IS NULL
      THROW 50010, 'Booking not found.', 1;
    IF @BookingStatus = 'Completed'
      THROW 50011, 'Booking already returned.', 1;
    IF @BookingStatus = 'Cancelled'
      THROW 50012, 'Cannot return a cancelled booking.', 1;

    SELECT @DailyRate = dailyRate FROM Vehicles WHERE id = @VehicleId;

    -- Calculate late fee
    SET @LateDays = CASE WHEN @ActualReturnDate > @EndDate THEN DATEDIFF(DAY, @EndDate, @ActualReturnDate) ELSE 0 END;
    SET @LateFee  = @LateDays * @DailyRate * 0.5;

    -- Insert return record
    INSERT INTO Returns (bookingId, actualReturnDate, lateDays, lateFee, vehicleCondition, processedById, notes, createdAt)
    VALUES (@BookingId, @ActualReturnDate, @LateDays, @LateFee, @VehicleCondition, @ProcessedById, @Notes, GETDATE());

    -- Update booking status
    UPDATE Bookings SET status = 'Completed', updatedAt = GETDATE() WHERE id = @BookingId;

    -- Update payment if late fee exists
    IF @LateFee > 0
      UPDATE Payments SET amountPaid = amountPaid + @LateFee WHERE bookingId = @BookingId;

    -- Restore vehicle status
    DECLARE @NewStatus NVARCHAR(20) = CASE WHEN @VehicleCondition = 'Major Damage' THEN 'OutOfOrder' ELSE 'Available' END;
    UPDATE Vehicles SET status = @NewStatus, updatedAt = GETDATE() WHERE id = @VehicleId;

    -- Notification
    INSERT INTO Notifications (title, message, type, isRead, createdAt)
    VALUES ('Vehicle Returned', 'Vehicle returned for Booking #' + CAST(@BookingId AS NVARCHAR) + '. Late fee: PKR ' + CAST(@LateFee AS NVARCHAR), 'return', 0, GETDATE());

    COMMIT TRANSACTION;
  END TRY
  BEGIN CATCH
    ROLLBACK TRANSACTION;
    THROW;
  END CATCH
END;
GO

-- SQL_STORED_PROCEDURE: usp_ReconcilePayment
CREATE OR ALTER PROCEDURE dbo.usp_ReconcilePayment @PaymentId INT AS BEGIN SET NOCOUNT ON; DECLARE @charges DECIMAL(10,2),@paid DECIMAL(10,2),@refunds DECIMAL(10,2),@deductions DECIMAL(10,2),@outstanding DECIMAL(10,2); SELECT @charges=ISNULL(SUM(CASE WHEN type='Charge' THEN amount WHEN type='Credit' THEN -amount ELSE 0 END),0),@paid=ISNULL(SUM(CASE WHEN type='Payment' THEN amount ELSE 0 END),0),@refunds=ISNULL(SUM(CASE WHEN type='Refund' THEN amount ELSE 0 END),0),@deductions=ISNULL(SUM(CASE WHEN type='DepositDeduction' THEN amount ELSE 0 END),0) FROM dbo.PaymentTransactions WHERE paymentId=@PaymentId AND status='Verified'; SET @outstanding=CASE WHEN @charges-@deductions-(@paid-@refunds)>0 THEN @charges-@deductions-(@paid-@refunds) ELSE 0 END; UPDATE dbo.Payments SET amountDue=@charges,amountPaid=@paid,refundedAmount=@refunds,status=CASE WHEN @paid>0 AND @refunds=@paid AND @outstanding=0 THEN 'Refunded' WHEN @refunds>0 THEN 'PartiallyRefunded' WHEN @paid=0 AND @deductions=0 THEN 'Unpaid' WHEN @outstanding=0 THEN 'Paid' ELSE 'Partial' END,reconciledAt=SYSUTCDATETIME() WHERE id=@PaymentId; SELECT @charges charges,@paid payments,@refunds refunds,@deductions depositDeductions,@outstanding outstanding; END
GO

-- SQL_STORED_PROCEDURE: usp_RecordMaintenanceInspection
CREATE OR ALTER PROCEDURE dbo.usp_RecordMaintenanceInspection @VehicleId INT,@BookingId INT=NULL,@WorkOrderId INT=NULL,@InspectionType NVARCHAR(30),@InspectorEmployeeId INT,@Odometer INT=NULL,@FuelLevel NVARCHAR(20)=NULL,@Result NVARCHAR(20),@Notes NVARCHAR(2000)=NULL AS BEGIN SET NOCOUNT ON; SET XACT_ABORT ON; SET TRANSACTION ISOLATION LEVEL SERIALIZABLE; BEGIN TRAN; IF @Result NOT IN('Pass','Fail') THROW 51200,'Inspection result must be Pass or Fail.',1; IF @Odometer IS NOT NULL AND @Odometer<0 THROW 51207,'Odometer must be non-negative.',1; IF NOT EXISTS(SELECT 1 FROM dbo.Employees e JOIN dbo.Users u ON u.id=e.userId JOIN dbo.Roles r ON r.id=u.roleId WHERE e.id=@InspectorEmployeeId AND e.isActive=1 AND r.name='Maintenance') THROW 51201,'Active Maintenance inspector required.',1; DECLARE @lock INT,@resource NVARCHAR(100),@currentOdometer INT; SET @resource=CONCAT('Vehicle:',@VehicleId); EXEC @lock=sp_getapplock @Resource=@resource,@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=5000; IF @lock<0 THROW 51202,'Vehicle inspection is busy.',1; SELECT @currentOdometer=currentOdometer FROM dbo.Vehicles WITH(UPDLOCK,HOLDLOCK) WHERE id=@VehicleId; IF @@ROWCOUNT=0 THROW 51203,'Vehicle not found.',1; IF @Odometer IS NOT NULL AND @currentOdometer IS NOT NULL AND @Odometer<@currentOdometer THROW 51204,'Odometer cannot decrease.',1; IF @BookingId IS NOT NULL AND NOT EXISTS(SELECT 1 FROM dbo.Bookings WHERE id=@BookingId AND vehicleId=@VehicleId) THROW 51205,'Booking vehicle mismatch.',1; IF @WorkOrderId IS NOT NULL AND NOT EXISTS(SELECT 1 FROM dbo.WorkOrders WHERE id=@WorkOrderId AND vehicleId=@VehicleId AND status='AwaitingInspection') THROW 51206,'Work order is not awaiting inspection.',1; INSERT dbo.Inspections(vehicleId,bookingId,workOrderId,inspectionType,inspectorEmployeeId,odometer,fuelLevel,conditionResult,notes) VALUES(@VehicleId,@BookingId,@WorkOrderId,@InspectionType,@InspectorEmployeeId,@Odometer,@FuelLevel,@Result,@Notes); DECLARE @inspectionId INT=SCOPE_IDENTITY(); UPDATE dbo.Vehicles SET currentOdometer=COALESCE(@Odometer,currentOdometer),fitnessStatus=CASE WHEN @Result='Pass' THEN 'Fit' ELSE 'Unfit' END,fitnessClearedAt=CASE WHEN @Result='Pass' THEN SYSUTCDATETIME() ELSE NULL END,fitnessClearedByEmployeeId=CASE WHEN @Result='Pass' THEN @InspectorEmployeeId ELSE NULL END,status=CASE WHEN @Result='Fail' THEN 'MaintenanceHold' WHEN status IN('MaintenanceHold','InspectionDue','UnderMaintenance') THEN 'Available' ELSE status END,version=version+1 WHERE id=@VehicleId; IF @WorkOrderId IS NOT NULL BEGIN IF @Result='Fail' UPDATE dbo.WorkOrders SET status='Rework',fitnessDecision='Unfit',version=version+1,updatedAt=SYSUTCDATETIME() WHERE id=@WorkOrderId; ELSE BEGIN DECLARE @cost DECIMAL(10,2); SELECT @cost=w.laborCost+COALESCE(SUM(p.quantityUsed*p.unitCostSnapshot),0) FROM dbo.WorkOrders w LEFT JOIN dbo.WorkOrderParts p ON p.workOrderId=w.id WHERE w.id=@WorkOrderId GROUP BY w.laborCost; UPDATE dbo.WorkOrders SET status='Completed',actualEnd=SYSUTCDATETIME(),fitnessDecision='Fit',version=version+1,updatedAt=SYSUTCDATETIME() WHERE id=@WorkOrderId; UPDATE dbo.RepairRequests SET status='Closed',updatedAt=SYSUTCDATETIME() WHERE id=(SELECT repairRequestId FROM dbo.WorkOrders WHERE id=@WorkOrderId); IF NOT EXISTS(SELECT 1 FROM dbo.MaintenanceRecords WHERE workOrderId=@WorkOrderId) INSERT dbo.MaintenanceRecords(vehicleId,maintenanceType,scheduledDate,completedDate,cost,notes,status,workOrderId,odometer,fitnessResult,clearedByEmployeeId) VALUES(@VehicleId,'WorkOrder',SYSUTCDATETIME(),SYSUTCDATETIME(),@cost,@Notes,'Completed',@WorkOrderId,@Odometer,'Fit',@InspectorEmployeeId); END END; SELECT @inspectionId id; COMMIT; END
GO

-- SQL_STORED_PROCEDURE: usp_RecordPayment
-- =============================================
-- SP 3: Record Payment
-- =============================================
CREATE OR ALTER PROCEDURE usp_RecordPayment
  @BookingId     INT,
  @AmountPaid    DECIMAL(10,2),
  @PaymentMethod NVARCHAR(20),
  @ReceivedById  INT
AS
BEGIN
  SET NOCOUNT ON;
  BEGIN TRY
    BEGIN TRANSACTION;

    DECLARE @TotalAmount DECIMAL(10,2), @CurrentPaid DECIMAL(10,2);
    SELECT @TotalAmount = b.totalAmount, @CurrentPaid = ISNULL(p.amountPaid, 0)
    FROM Bookings b LEFT JOIN Payments p ON p.bookingId = b.id
    WHERE b.id = @BookingId;

    IF @TotalAmount IS NULL THROW 50020, 'Booking not found.', 1;

    DECLARE @NewTotal DECIMAL(10,2) = @CurrentPaid + @AmountPaid;
    DECLARE @NewStatus NVARCHAR(10) = CASE
      WHEN @NewTotal >= @TotalAmount THEN 'Paid'
      WHEN @NewTotal > 0            THEN 'Partial'
      ELSE 'Unpaid' END;

    UPDATE Payments
    SET amountPaid = @NewTotal, paymentMethod = @PaymentMethod,
        status = @NewStatus, paymentDate = GETDATE(), receivedById = @ReceivedById
    WHERE bookingId = @BookingId;

    -- Confirm booking if fully paid
    IF @NewStatus = 'Paid'
      UPDATE Bookings SET status = 'Confirmed', updatedAt = GETDATE() WHERE id = @BookingId AND status = 'Unconfirmed';

    INSERT INTO Notifications (title, message, type, isRead, createdAt)
    VALUES ('Payment Received', 'PKR ' + CAST(@AmountPaid AS NVARCHAR) + ' received for Booking #' + CAST(@BookingId AS NVARCHAR), 'payment', 0, GETDATE());

    COMMIT TRANSACTION;
  END TRY
  BEGIN CATCH
    ROLLBACK TRANSACTION;
    THROW;
  END CATCH
END;
GO

-- SQL_STORED_PROCEDURE: usp_ScheduleMaintenance
CREATE OR ALTER PROCEDURE dbo.usp_ScheduleMaintenance @VehicleId INT,@RepairRequestId INT=NULL,@ProviderId INT=NULL,@AssignedEmployeeId INT,@Start DATETIME2,@End DATETIME2,@Emergency BIT=0,@Reason NVARCHAR(500)=NULL AS BEGIN SET NOCOUNT ON; SET XACT_ABORT ON; SET TRANSACTION ISOLATION LEVEL SERIALIZABLE; BEGIN TRAN; IF @End<=@Start THROW 51020,'Invalid maintenance dates.',1; IF @Emergency=1 AND NULLIF(LTRIM(RTRIM(@Reason)),'') IS NULL THROW 51130,'Emergency reason is required.',1; IF @RepairRequestId IS NOT NULL AND NOT EXISTS(SELECT 1 FROM dbo.RepairRequests WITH(UPDLOCK,HOLDLOCK) WHERE id=@RepairRequestId AND vehicleId=@VehicleId AND status IN('Open','Triaged')) THROW 51131,'Repair request is unavailable or belongs to another vehicle.',1; DECLARE @lock INT,@resource NVARCHAR(100); SET @resource=CONCAT('Vehicle:',@VehicleId); EXEC @lock=sp_getapplock @Resource=@resource,@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=5000; IF @lock<0 THROW 51021,'Vehicle schedule is busy.',1; IF EXISTS(SELECT 1 FROM dbo.WorkOrders WITH(UPDLOCK,HOLDLOCK) WHERE vehicleId=@VehicleId AND status IN('Scheduled','InProgress','AwaitingInspection','Rework') AND scheduledStart<@End AND scheduledEnd>@Start) THROW 51022,'Vehicle has a maintenance conflict.',1; IF @Emergency=0 AND EXISTS(SELECT 1 FROM dbo.Bookings WITH(UPDLOCK,HOLDLOCK) WHERE vehicleId=@VehicleId AND status IN('Requested','Approved','DriverPending','ReadyForCheckout','CheckedOut','ReturnPending','Confirmed','Unconfirmed') AND startDate<@End AND endDate>@Start) THROW 51022,'Vehicle has a scheduling conflict.',1; IF @Emergency=1 UPDATE dbo.Bookings SET resolutionRequiredAt=COALESCE(resolutionRequiredAt,SYSUTCDATETIME()),resolutionReason=CONCAT('Emergency maintenance: ',@Reason) WHERE vehicleId=@VehicleId AND status IN('Requested','Approved','DriverPending','ReadyForCheckout','Confirmed','Unconfirmed') AND startDate<@End AND endDate>@Start; DECLARE @created TABLE(id INT); INSERT dbo.WorkOrders(vehicleId,repairRequestId,providerId,assignedMaintenanceEmployeeId,scheduledStart,scheduledEnd,status,diagnosis) OUTPUT inserted.id INTO @created VALUES(@VehicleId,@RepairRequestId,@ProviderId,@AssignedEmployeeId,@Start,@End,CASE WHEN @Emergency=1 THEN 'InProgress' ELSE 'Scheduled' END,CASE WHEN @Emergency=1 THEN @Reason ELSE NULL END); IF @RepairRequestId IS NOT NULL UPDATE dbo.RepairRequests SET status='WorkOrderCreated',triagedByEmployeeId=@AssignedEmployeeId,updatedAt=SYSUTCDATETIME() WHERE id=@RepairRequestId AND vehicleId=@VehicleId; SELECT id FROM @created; COMMIT; END
GO

-- SQL_TRIGGER: trg_AuditLogs_Immutable
CREATE OR ALTER TRIGGER dbo.trg_AuditLogs_Immutable ON dbo.AuditLogs INSTEAD OF UPDATE,DELETE AS BEGIN THROW 51040,'Audit logs are immutable.',1; END
GO

-- SQL_TRIGGER: trg_Employees_RoleMirror
CREATE OR ALTER TRIGGER dbo.trg_Employees_RoleMirror ON dbo.Employees AFTER INSERT,UPDATE AS BEGIN SET NOCOUNT ON; IF EXISTS(SELECT 1 FROM inserted e JOIN dbo.Users u ON u.id=e.userId WHERE e.userId IS NOT NULL AND e.roleId<>u.roleId) THROW 51100,'Employees.roleId must mirror Users.roleId.',1; END
GO

-- SQL_TRIGGER: trg_OverdueAlert
-- Auto notification on overdue
CREATE OR ALTER TRIGGER trg_OverdueAlert
ON Bookings AFTER UPDATE
AS
BEGIN
  INSERT INTO Notifications (title, message, type, isRead, createdAt)
  SELECT 'Booking Overdue',
    'Booking ' + i.bookingCode + ' is past its end date.',
    'overdue', 0, GETDATE()
  FROM inserted i
  WHERE i.endDate < GETDATE()
    AND i.status NOT IN ('Completed','Cancelled');
END;
GO

-- SQL_TRIGGER: trg_PaymentTransactions_Immutable
CREATE OR ALTER TRIGGER dbo.trg_PaymentTransactions_Immutable ON dbo.PaymentTransactions AFTER UPDATE,DELETE AS BEGIN SET NOCOUNT ON; IF EXISTS(SELECT 1 FROM deleted WHERE status='Verified') BEGIN RAISERROR('Verified financial transactions are immutable.',16,1); ROLLBACK TRANSACTION; END END
GO

-- SQL_TRIGGER: trg_PreventDoubleBooking
CREATE OR ALTER TRIGGER trg_PreventDoubleBooking
ON Bookings AFTER INSERT
AS
BEGIN
  IF EXISTS (
    SELECT 1 FROM inserted i
    INNER JOIN Bookings b ON b.vehicleId = i.vehicleId AND b.id <> i.id
    WHERE b.status IN ('Confirmed','Unconfirmed')
      AND NOT (i.endDate <= b.startDate OR i.startDate >= b.endDate)
  )
  BEGIN
    RAISERROR('Vehicle is already booked for this date range.', 16, 1);
    ROLLBACK TRANSACTION;
    RETURN;
  END
END;
GO

-- SQL_TRIGGER: trg_Users_SyncEmployeeRole
CREATE OR ALTER TRIGGER dbo.trg_Users_SyncEmployeeRole ON dbo.Users AFTER UPDATE AS BEGIN SET NOCOUNT ON; IF UPDATE(roleId) UPDATE e SET roleId=i.roleId FROM dbo.Employees e JOIN inserted i ON i.id=e.userId WHERE e.roleId<>i.roleId; END
GO

/* Supporting indexes. These statements are idempotent on the existing database. */

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'[dbo].[AuditLogs]') AND name=N'AuditLogs_entity_idx')
  CREATE NONCLUSTERED INDEX [AuditLogs_entity_idx] ON [dbo].[AuditLogs] ([entityType] ASC,[entityId] ASC,[createdAt] ASC);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'[dbo].[Bookings]') AND name=N'Bookings_schedule_idx')
  CREATE NONCLUSTERED INDEX [Bookings_schedule_idx] ON [dbo].[Bookings] ([vehicleId] ASC,[status] ASC,[startDate] ASC,[endDate] ASC);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'[dbo].[CancellationRequests]') AND name=N'CancellationRequests_pending_unique')
  CREATE UNIQUE NONCLUSTERED INDEX [CancellationRequests_pending_unique] ON [dbo].[CancellationRequests] ([bookingId] ASC) WHERE ([status]='Pending');
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'[dbo].[Customers]') AND name=N'Customers_licenseNumber_unique')
  CREATE UNIQUE NONCLUSTERED INDEX [Customers_licenseNumber_unique] ON [dbo].[Customers] ([licenseNumber] ASC) WHERE ([licenseNumber] IS NOT NULL AND [licenseNumber]<>'');
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'[dbo].[DriverAssignments]') AND name=N'DriverAssignments_current_booking_unique')
  CREATE UNIQUE NONCLUSTERED INDEX [DriverAssignments_current_booking_unique] ON [dbo].[DriverAssignments] ([bookingId] ASC) WHERE ([status] IN ('Proposed', 'Accepted', 'InProgress', 'Interrupted'));
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'[dbo].[DriverAssignments]') AND name=N'DriverAssignments_schedule_idx')
  CREATE NONCLUSTERED INDEX [DriverAssignments_schedule_idx] ON [dbo].[DriverAssignments] ([driverEmployeeId] ASC,[status] ASC,[plannedStart] ASC,[plannedEnd] ASC);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'[dbo].[DriverUnavailability]') AND name=N'DriverUnavailability_schedule_idx')
  CREATE NONCLUSTERED INDEX [DriverUnavailability_schedule_idx] ON [dbo].[DriverUnavailability] ([driverEmployeeId] ASC,[status] ASC,[startAt] ASC,[endAt] ASC);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'[dbo].[MaintenanceRecords]') AND name=N'MaintenanceRecords_workOrder_unique')
  CREATE UNIQUE NONCLUSTERED INDEX [MaintenanceRecords_workOrder_unique] ON [dbo].[MaintenanceRecords] ([workOrderId] ASC) WHERE ([workOrderId] IS NOT NULL);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'[dbo].[Notifications]') AND name=N'Notifications_dedupe_unique')
  CREATE UNIQUE NONCLUSTERED INDEX [Notifications_dedupe_unique] ON [dbo].[Notifications] ([deduplicationKey] ASC) WHERE ([deduplicationKey] IS NOT NULL);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'[dbo].[Notifications]') AND name=N'Notifications_deduplication_unique')
  CREATE UNIQUE NONCLUSTERED INDEX [Notifications_deduplication_unique] ON [dbo].[Notifications] ([deduplicationKey] ASC) WHERE ([deduplicationKey] IS NOT NULL);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'[dbo].[Notifications]') AND name=N'Notifications_user_read_idx')
  CREATE NONCLUSTERED INDEX [Notifications_user_read_idx] ON [dbo].[Notifications] ([userId] ASC,[isRead] ASC,[createdAt] ASC);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'[dbo].[PaymentTransactions]') AND name=N'PaymentTransactions_idempotency_unique')
  CREATE UNIQUE NONCLUSTERED INDEX [PaymentTransactions_idempotency_unique] ON [dbo].[PaymentTransactions] ([idempotencyKey] ASC);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'[dbo].[PaymentTransactions]') AND name=N'PaymentTransactions_receipt_unique')
  CREATE UNIQUE NONCLUSTERED INDEX [PaymentTransactions_receipt_unique] ON [dbo].[PaymentTransactions] ([receiptNumber] ASC) WHERE ([receiptNumber] IS NOT NULL);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'[dbo].[Users]') AND name=N'Users_customerId_unique')
  CREATE UNIQUE NONCLUSTERED INDEX [Users_customerId_unique] ON [dbo].[Users] ([customerId] ASC) WHERE ([customerId] IS NOT NULL);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'[dbo].[WorkOrders]') AND name=N'WorkOrders_repairRequest_unique')
  CREATE UNIQUE NONCLUSTERED INDEX [WorkOrders_repairRequest_unique] ON [dbo].[WorkOrders] ([repairRequestId] ASC) WHERE ([repairRequestId] IS NOT NULL);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'[dbo].[WorkOrders]') AND name=N'WorkOrders_schedule_idx')
  CREATE NONCLUSTERED INDEX [WorkOrders_schedule_idx] ON [dbo].[WorkOrders] ([vehicleId] ASC,[status] ASC,[scheduledStart] ASC,[scheduledEnd] ASC);
GO
