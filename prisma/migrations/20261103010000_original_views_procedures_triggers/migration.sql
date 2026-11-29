-- Original CarRentPro views, stored procedures and triggers (2 views, 9 procedures, 2 triggers),
-- extracted verbatim from the 3-June-2026 CarRentalDB backup documented in CarRentPro_Project_Report.pdf.
-- Each object is created via EXEC so the whole script runs as one batch (Prisma does not support GO).

BEGIN TRY
BEGIN TRAN;

-- vw_ActiveBookings
EXEC(N'-- =============================================
-- SQL VIEWS
-- =============================================

CREATE   VIEW vw_ActiveBookings AS
SELECT
  b.id, b.bookingCode, b.startDate, b.endDate, b.totalDays,
  b.totalAmount, b.status, b.createdAt,
  c.fullName AS customerName, c.phone AS customerPhone, c.cnic,
  v.make + '' '' + v.model AS vehicleName, v.registrationNumber, v.category, v.dailyRate,
  br.name AS branchName, br.city,
  e.fullName AS processedByName,
  p.status AS paymentStatus, p.paymentMethod, p.amountPaid
FROM Bookings b
INNER JOIN Customers c  ON c.id = b.customerId
INNER JOIN Vehicles  v  ON v.id = b.vehicleId
INNER JOIN Branches  br ON br.id = v.branchId
INNER JOIN Employees e  ON e.id = b.processedById
LEFT  JOIN Payments  p  ON p.bookingId = b.id
WHERE b.status IN (''Confirmed'',''Unconfirmed'');');

-- vw_VehicleFleetSummary
EXEC(N'CREATE   VIEW vw_VehicleFleetSummary AS
SELECT
  v.id, v.registrationNumber, v.make, v.model, v.year,
  v.color, v.category, v.dailyRate, v.status,
  br.name AS branchName, br.city,
  (SELECT COUNT(*) FROM Bookings WHERE vehicleId = v.id) AS totalBookings,
  (SELECT COUNT(*) FROM Bookings WHERE vehicleId = v.id AND status=''Completed'') AS completedRentals,
  (SELECT ISNULL(SUM(totalAmount),0) FROM Bookings WHERE vehicleId = v.id AND status=''Completed'') AS totalRevenue,
  (SELECT TOP 1 scheduledDate FROM MaintenanceRecords WHERE vehicleId=v.id AND status=''Scheduled'' ORDER BY scheduledDate) AS nextMaintenance
FROM Vehicles v
INNER JOIN Branches br ON br.id = v.branchId;');

-- usp_CheckVehicleAvailability
EXEC(N'-- =============================================
-- SP 9: Check Vehicle Availability
-- =============================================
CREATE   PROCEDURE usp_CheckVehicleAvailability
  @StartDate  DATE,
  @EndDate    DATE,
  @Category   NVARCHAR(30) = NULL,
  @MaxRate    DECIMAL(10,2) = NULL
AS
BEGIN
  SET NOCOUNT ON;
  SELECT
    v.id, v.registrationNumber, v.make, v.model, v.year,
    v.color, v.category, v.dailyRate, v.status,
    br.name AS branchName, br.city
  FROM Vehicles v
  INNER JOIN Branches br ON br.id = v.branchId
  WHERE v.status = ''Available''
    AND (@Category IS NULL OR v.category = @Category)
    AND (@MaxRate  IS NULL OR v.dailyRate <= @MaxRate)
    AND v.id NOT IN (
      SELECT vehicleId FROM Bookings
      WHERE status IN (''Confirmed'',''Unconfirmed'')
        AND NOT (@EndDate <= startDate OR @StartDate >= endDate)
    )
  ORDER BY v.dailyRate ASC;
END;');

-- usp_CreateBooking
EXEC(N'-- =============================================
-- SP 1: Create Booking with full validation
-- =============================================
CREATE   PROCEDURE usp_CreateBooking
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
      THROW 50001, ''Vehicle not found.'', 1;

    IF @VehicleStatus != ''Available''
      THROW 50002, ''Vehicle is not available for booking.'', 1;

    -- Check no overlapping confirmed booking
    IF EXISTS (
      SELECT 1 FROM Bookings
      WHERE vehicleId = @VehicleId
        AND status IN (''Confirmed'',''Unconfirmed'')
        AND NOT (@EndDate <= startDate OR @StartDate >= endDate)
    )
      THROW 50003, ''Vehicle already booked for these dates.'', 1;

    -- Validate dates
    IF @StartDate >= @EndDate
      THROW 50004, ''End date must be after start date.'', 1;

    -- Calculate totals
    DECLARE @TotalDays INT = DATEDIFF(DAY, @StartDate, @EndDate);
    SET @TotalAmount = @TotalDays * @DailyRate;

    -- Generate booking code
    DECLARE @NextId INT;
    SELECT @NextId = ISNULL(MAX(id), 0) + 1 FROM Bookings;
    SET @BookingCode = ''#BOK-'' + RIGHT(''0000'' + CAST(@NextId AS NVARCHAR), 4);

    -- Insert booking
    INSERT INTO Bookings (bookingCode, customerId, vehicleId, startDate, endDate, totalDays, totalAmount, status, processedById, notes, createdAt, updatedAt)
    VALUES (@BookingCode, @CustomerId, @VehicleId, @StartDate, @EndDate, @TotalDays, @TotalAmount, ''Unconfirmed'', @ProcessedById, @Notes, GETDATE(), GETDATE());

    DECLARE @BookingId INT = SCOPE_IDENTITY();

    -- Insert payment record (unpaid)
    INSERT INTO Payments (bookingId, amountPaid, paymentMethod, status, receivedById, createdAt)
    VALUES (@BookingId, 0, @PaymentMethod, ''Unpaid'', @ProcessedById, GETDATE());

    -- Update vehicle status
    UPDATE Vehicles SET status = ''Rented'', updatedAt = GETDATE() WHERE id = @VehicleId;

    -- Insert notification
    INSERT INTO Notifications (title, message, type, isRead, createdAt)
    VALUES (''New Booking Created'', ''Booking '' + @BookingCode + '' has been created.'', ''booking'', 0, GETDATE());

    COMMIT TRANSACTION;
  END TRY
  BEGIN CATCH
    ROLLBACK TRANSACTION;
    THROW;
  END CATCH
END;');

-- usp_GetDashboardSummary
EXEC(N'-- =============================================
-- SP 4: Dashboard Summary (all 6 tiles in 1 call)
-- =============================================
CREATE   PROCEDURE usp_GetDashboardSummary
AS
BEGIN
  SET NOCOUNT ON;
  SELECT
    (SELECT COUNT(*) FROM Customers)                                    AS TotalClients,
    (SELECT COUNT(*) FROM Bookings)                                     AS TotalBookings,
    (SELECT COUNT(*) FROM Vehicles)                                     AS TotalVehicles,
    (SELECT COUNT(*) FROM Vehicles WHERE status = ''Available'')          AS AvailableVehicles,
    (SELECT COUNT(*) FROM Bookings WHERE status = ''Cancelled'')          AS CancelledBookings,
    (SELECT COUNT(*) FROM Bookings WHERE status = ''Unconfirmed'')        AS UnconfirmedReservations,
    (SELECT ISNULL(SUM(amountPaid),0) FROM Payments WHERE status=''Paid'') AS TotalIncome,
    (SELECT ISNULL(SUM(amount),0) FROM Expenses)                        AS TotalExpense,
    (SELECT ISNULL(SUM(totalAmount),0) FROM Bookings)                   AS TotalCartValue,
    (SELECT COUNT(*) FROM Vehicles WHERE status = ''Rented'')             AS RentedVehicles,
    (SELECT COUNT(*) FROM Bookings
     WHERE status = ''Completed''
       AND MONTH(createdAt) = MONTH(GETDATE())
       AND YEAR(createdAt)  = YEAR(GETDATE()))                          AS CompletedThisMonth;
END;');

-- usp_GetFinancialKPIs
EXEC(N'-- =============================================
-- SP 7: Financial KPIs with date range
-- =============================================
CREATE   PROCEDURE usp_GetFinancialKPIs
  @FromDate DATE,
  @ToDate   DATE
AS
BEGIN
  SET NOCOUNT ON;
  SELECT
    ISNULL(SUM(CASE WHEN p.status=''Paid'' THEN p.amountPaid ELSE 0 END), 0)    AS TotalIncome,
    (SELECT ISNULL(SUM(amount),0) FROM Expenses WHERE CAST(expenseDate AS DATE) BETWEEN @FromDate AND @ToDate) AS TotalExpense,
    ISNULL(SUM(CASE WHEN p.status=''Paid'' THEN p.amountPaid ELSE 0 END), 0)
      - (SELECT ISNULL(SUM(amount),0) FROM Expenses WHERE CAST(expenseDate AS DATE) BETWEEN @FromDate AND @ToDate) AS NetRevenue,
    COUNT(b.id)                                                                 AS TotalBookings,
    ISNULL(SUM(b.totalAmount), 0)                                               AS TotalCartValue,
    CASE WHEN COUNT(b.id) > 0
      THEN CAST(SUM(CASE WHEN b.status=''Completed'' THEN 1.0 ELSE 0 END) / COUNT(b.id) * 100 AS DECIMAL(5,2))
      ELSE 0 END                                                                AS ConversionRate
  FROM Bookings b
  LEFT JOIN Payments p ON p.bookingId = b.id
  WHERE CAST(b.createdAt AS DATE) BETWEEN @FromDate AND @ToDate;
END;');

-- usp_GetMonthlyCollectionReport
EXEC(N'-- =============================================
-- SP 5: Monthly Collection Report (matches Nizi screenshot exactly)
-- =============================================
CREATE   PROCEDURE usp_GetMonthlyCollectionReport
  @Month INT,
  @Year  INT,
  @BranchId INT = NULL
AS
BEGIN
  SET NOCOUNT ON;
  SELECT
    b.bookingCode                                        AS [Booking ID],
    c.fullName                                           AS [Customer Name],
    v.make + '' '' + v.model + '' ('' + v.registrationNumber + '')'' AS [Vehicle],
    c.phone                                              AS [Contact],
    p.paymentMethod                                      AS [Payment Method],
    FORMAT(b.totalAmount, ''N0'')                          AS [Rent (PKR)],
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
END;');

-- usp_GetMonthlyRevenue
EXEC(N'-- =============================================
-- SP 8: Monthly Revenue (last 6 months chart)
-- =============================================
CREATE   PROCEDURE usp_GetMonthlyRevenue
AS
BEGIN
  SET NOCOUNT ON;
  SELECT
    YEAR(b.createdAt)         AS [Year],
    MONTH(b.createdAt)        AS [Month],
    DATENAME(MONTH,b.createdAt) AS [MonthName],
    ISNULL(SUM(CASE WHEN p.status=''Paid'' THEN p.amountPaid ELSE 0 END),0) AS Income,
    (SELECT ISNULL(SUM(e.amount),0) FROM Expenses e
     WHERE MONTH(e.expenseDate)=MONTH(b.createdAt)
       AND YEAR(e.expenseDate)=YEAR(b.createdAt))                          AS Expense
  FROM Bookings b
  LEFT JOIN Payments p ON p.bookingId = b.id
  WHERE b.createdAt >= DATEADD(MONTH, -6, GETDATE())
  GROUP BY YEAR(b.createdAt), MONTH(b.createdAt), DATENAME(MONTH,b.createdAt)
  ORDER BY [Year], [Month];
END;');

-- usp_GetOverdueRentals
EXEC(N'-- =============================================
-- SP 6: Get Overdue Rentals
-- =============================================
CREATE   PROCEDURE usp_GetOverdueRentals
AS
BEGIN
  SET NOCOUNT ON;
  SELECT
    b.bookingCode,
    c.fullName       AS customerName,
    c.phone          AS customerPhone,
    v.make + '' '' + v.model AS vehicle,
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
    AND b.status NOT IN (''Completed'',''Cancelled'')
  ORDER BY daysOverdue DESC;
END;');

-- usp_ProcessReturn
EXEC(N'-- =============================================
-- SP 2: Process Return with late fee calculation
-- =============================================
CREATE   PROCEDURE usp_ProcessReturn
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
      THROW 50010, ''Booking not found.'', 1;
    IF @BookingStatus = ''Completed''
      THROW 50011, ''Booking already returned.'', 1;
    IF @BookingStatus = ''Cancelled''
      THROW 50012, ''Cannot return a cancelled booking.'', 1;

    SELECT @DailyRate = dailyRate FROM Vehicles WHERE id = @VehicleId;

    -- Calculate late fee
    SET @LateDays = CASE WHEN @ActualReturnDate > @EndDate THEN DATEDIFF(DAY, @EndDate, @ActualReturnDate) ELSE 0 END;
    SET @LateFee  = @LateDays * @DailyRate * 0.5;

    -- Insert return record
    INSERT INTO Returns (bookingId, actualReturnDate, lateDays, lateFee, vehicleCondition, processedById, notes, createdAt)
    VALUES (@BookingId, @ActualReturnDate, @LateDays, @LateFee, @VehicleCondition, @ProcessedById, @Notes, GETDATE());

    -- Update booking status
    UPDATE Bookings SET status = ''Completed'', updatedAt = GETDATE() WHERE id = @BookingId;

    -- Update payment if late fee exists
    IF @LateFee > 0
      UPDATE Payments SET amountPaid = amountPaid + @LateFee WHERE bookingId = @BookingId;

    -- Restore vehicle status
    DECLARE @NewStatus NVARCHAR(20) = CASE WHEN @VehicleCondition = ''Major Damage'' THEN ''OutOfOrder'' ELSE ''Available'' END;
    UPDATE Vehicles SET status = @NewStatus, updatedAt = GETDATE() WHERE id = @VehicleId;

    -- Notification
    INSERT INTO Notifications (title, message, type, isRead, createdAt)
    VALUES (''Vehicle Returned'', ''Vehicle returned for Booking #'' + CAST(@BookingId AS NVARCHAR) + ''. Late fee: PKR '' + CAST(@LateFee AS NVARCHAR), ''return'', 0, GETDATE());

    COMMIT TRANSACTION;
  END TRY
  BEGIN CATCH
    ROLLBACK TRANSACTION;
    THROW;
  END CATCH
END;');

-- usp_RecordPayment
EXEC(N'-- =============================================
-- SP 3: Record Payment
-- =============================================
CREATE   PROCEDURE usp_RecordPayment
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

    IF @TotalAmount IS NULL THROW 50020, ''Booking not found.'', 1;

    DECLARE @NewTotal DECIMAL(10,2) = @CurrentPaid + @AmountPaid;
    DECLARE @NewStatus NVARCHAR(10) = CASE
      WHEN @NewTotal >= @TotalAmount THEN ''Paid''
      WHEN @NewTotal > 0            THEN ''Partial''
      ELSE ''Unpaid'' END;

    UPDATE Payments
    SET amountPaid = @NewTotal, paymentMethod = @PaymentMethod,
        status = @NewStatus, paymentDate = GETDATE(), receivedById = @ReceivedById
    WHERE bookingId = @BookingId;

    -- Confirm booking if fully paid
    IF @NewStatus = ''Paid''
      UPDATE Bookings SET status = ''Confirmed'', updatedAt = GETDATE() WHERE id = @BookingId AND status = ''Unconfirmed'';

    INSERT INTO Notifications (title, message, type, isRead, createdAt)
    VALUES (''Payment Received'', ''PKR '' + CAST(@AmountPaid AS NVARCHAR) + '' received for Booking #'' + CAST(@BookingId AS NVARCHAR), ''payment'', 0, GETDATE());

    COMMIT TRANSACTION;
  END TRY
  BEGIN CATCH
    ROLLBACK TRANSACTION;
    THROW;
  END CATCH
END;');

-- trg_OverdueAlert
EXEC(N'-- Auto notification on overdue
CREATE   TRIGGER trg_OverdueAlert
ON Bookings AFTER UPDATE
AS
BEGIN
  INSERT INTO Notifications (title, message, type, isRead, createdAt)
  SELECT ''Booking Overdue'',
    ''Booking '' + i.bookingCode + '' is past its end date.'',
    ''overdue'', 0, GETDATE()
  FROM inserted i
  WHERE i.endDate < GETDATE()
    AND i.status NOT IN (''Completed'',''Cancelled'');
END;');

-- trg_PreventDoubleBooking
EXEC(N'CREATE   TRIGGER trg_PreventDoubleBooking
ON Bookings AFTER INSERT
AS
BEGIN
  IF EXISTS (
    SELECT 1 FROM inserted i
    INNER JOIN Bookings b ON b.vehicleId = i.vehicleId AND b.id <> i.id
    WHERE b.status IN (''Confirmed'',''Unconfirmed'')
      AND NOT (i.endDate <= b.startDate OR i.startDate >= b.endDate)
  )
  BEGIN
    RAISERROR(''Vehicle is already booked for this date range.'', 16, 1);
    ROLLBACK TRANSACTION;
    RETURN;
  END
END;');

COMMIT TRAN;
END TRY
BEGIN CATCH
IF @@TRANCOUNT > 0 ROLLBACK TRAN;
THROW
END CATCH
