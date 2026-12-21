/* CarRentPro Admin module: SSMS demonstrations. Read-only queries run immediately.
   Record-changing examples run only when @RunChanges=1 and valid IDs are supplied. */
USE [CarRentalDB];
GO
SET NOCOUNT ON;

DECLARE @FromDate date=DATEFROMPARTS(YEAR(GETDATE()),MONTH(GETDATE()),1), @ToDate date=EOMONTH(GETDATE()),
        @ReportMonth int=MONTH(GETDATE()),@ReportYear int=YEAR(GETDATE());

-- 1. Dashboard KPIs through the existing reporting procedure.
EXEC dbo.usp_GetDashboardSummary;

-- 2. Fleet list: physical state and fitness are deliberately separate.
SELECT v.id,v.registrationNumber,v.make,v.model,v.[year],v.status physicalStatus,
       v.fitnessStatus,b.name branch,v.dailyRate,v.currentOdometer
FROM dbo.Vehicles v JOIN dbo.Branches b ON b.id=v.branchId
ORDER BY b.name,v.registrationNumber;

-- 3. Customer verification queue and licence validity.
SELECT c.id,c.fullName,c.cnic,c.licenseNumber,c.licenseExpiry,c.verificationStatus,
       CASE WHEN c.licenseExpiry>=CAST(GETDATE() AS date) THEN 'Valid' ELSE 'Expired' END licenceState
FROM dbo.Customers c WHERE c.verificationStatus='Pending' ORDER BY c.createdAt;

-- 4. Booking approval/cancellation/resolution queues.
SELECT b.id,b.bookingCode,c.fullName,v.registrationNumber,b.rentalMode,b.startDate,b.endDate,
       b.totalAmount,b.securityDeposit,b.status,b.resolutionReason
FROM dbo.Bookings b JOIN dbo.Customers c ON c.id=b.customerId
JOIN dbo.Vehicles v ON v.id=b.vehicleId
WHERE b.status IN('Requested','DriverPending','ReadyForCheckout','ReturnPending') OR b.resolutionRequiredAt IS NOT NULL
ORDER BY b.startDate;

SELECT cr.id requestId,b.bookingCode,c.fullName,cr.reason,cr.status,cr.createdAt
FROM dbo.CancellationRequests cr JOIN dbo.Bookings b ON b.id=cr.bookingId
JOIN dbo.Customers c ON c.id=b.customerId WHERE cr.status='Pending' ORDER BY cr.createdAt;

-- 5. Drivers, licence status, availability, active assignments and approved leave.
SELECT e.id,e.fullName,dp.licenseNumber,dp.licenseExpiry,dp.availabilityStatus,
       SUM(CASE WHEN da.status IN('Proposed','Accepted','InProgress') THEN 1 ELSE 0 END) activeAssignments
FROM dbo.Employees e JOIN dbo.DriverProfiles dp ON dp.employeeId=e.id
LEFT JOIN dbo.DriverAssignments da ON da.driverEmployeeId=e.id
WHERE e.isActive=1 GROUP BY e.id,e.fullName,dp.licenseNumber,dp.licenseExpiry,dp.availabilityStatus;

SELECT du.id,e.fullName,du.startAt,du.endAt,du.[type],du.reason,du.status
FROM dbo.DriverUnavailability du JOIN dbo.Employees e ON e.id=du.driverEmployeeId
WHERE du.status='Requested' ORDER BY du.requestedAt;

-- 6. Immutable financial ledger and exact verified summary by booking.
SELECT b.bookingCode,p.status paymentStatus,
 SUM(CASE WHEN pt.status='Verified' AND pt.[type]='Charge' THEN pt.amount WHEN pt.status='Verified' AND pt.[type]='Credit' THEN -pt.amount ELSE 0 END) charges,
 SUM(CASE WHEN pt.status='Verified' AND pt.[type]='Payment' THEN pt.amount ELSE 0 END) payments,
 SUM(CASE WHEN pt.status='Verified' AND pt.[type]='Refund' THEN pt.amount ELSE 0 END) refunds,
 SUM(CASE WHEN pt.status='Verified' AND pt.[type]='DepositCollection' THEN pt.amount WHEN pt.status='Verified' AND pt.[type] IN('DepositDeduction','DepositRefund') THEN -pt.amount ELSE 0 END) depositLiability
FROM dbo.Bookings b JOIN dbo.Payments p ON p.bookingId=b.id
LEFT JOIN dbo.PaymentTransactions pt ON pt.paymentId=p.id GROUP BY b.bookingCode,p.status ORDER BY b.bookingCode;

-- 7. Monthly verified collections, refunds, general expenses and maintenance cost (counted once).
EXEC dbo.usp_GetMonthlyCollectionReport @Month=@ReportMonth,@Year=@ReportYear,@BranchId=NULL;
SELECT expenseType,SUM(amount) totalExpense FROM dbo.Expenses
WHERE expenseDate>=@FromDate AND expenseDate<DATEADD(day,1,@ToDate) GROUP BY expenseType;
SELECT SUM(wo.laborCost+ISNULL(parts.partsCost,0)) maintenanceCost
FROM dbo.WorkOrders wo OUTER APPLY(SELECT SUM(wp.quantityUsed*wp.unitCostSnapshot) partsCost FROM dbo.WorkOrderParts wp WHERE wp.workOrderId=wo.id) parts
WHERE wo.status='Completed' AND wo.actualEnd>=@FromDate AND wo.actualEnd<DATEADD(day,1,@ToDate);

-- 8. Employees, branches, roles and permissions.
SELECT e.id,e.fullName,e.employeeType,r.name roleName,b.name branchName,e.isActive
FROM dbo.Employees e JOIN dbo.Users u ON u.id=e.userId JOIN dbo.Roles r ON r.id=u.roleId JOIN dbo.Branches b ON b.id=e.branchId;
SELECT r.name roleName,p.module,p.name permissionName FROM dbo.RolePermissions rp
JOIN dbo.Roles r ON r.id=rp.roleId JOIN dbo.Permissions p ON p.id=rp.permissionId ORDER BY r.name,p.module,p.name;

-- 9. Policies and immutable audit trail.
SELECT [key],decimalValue,stringValue,description,updatedAt FROM dbo.PolicySettings ORDER BY [key];
SELECT TOP(100) a.createdAt,u.username,a.action,a.entityType,a.entityId,a.detail
FROM dbo.AuditLogs a LEFT JOIN dbo.Users u ON u.id=a.userId ORDER BY a.createdAt DESC;

-- Record-changing demonstrations (disabled by default).
DECLARE @RunChanges bit=0,@CustomerId int=NULL,@AdminEmployeeId int=NULL,@BookingId int=NULL;
IF @RunChanges=1
BEGIN
  IF DB_NAME()<>'CarRentalDB_Phase1_Test' THROW 52002,'Record-changing demonstrations are restricted to CarRentalDB_Phase1_Test.',1;
  IF @AdminEmployeeId IS NULL THROW 52000,'Supply @AdminEmployeeId.',1;
  BEGIN TRY
    BEGIN TRAN;
    -- Example: verify a customer.
    UPDATE dbo.Customers SET verificationStatus='Verified',verifiedAt=SYSUTCDATETIME(),verifiedByEmployeeId=@AdminEmployeeId
    WHERE id=@CustomerId AND verificationStatus='Pending';
    -- Example: approve a requested booking using an atomic state check.
    UPDATE dbo.Bookings SET status=CASE WHEN rentalMode='WithDriver' THEN 'DriverPending' ELSE 'ReadyForCheckout' END,
      approvedAt=SYSUTCDATETIME(),approvedByEmployeeId=@AdminEmployeeId,version=version+1
    WHERE id=@BookingId AND status='Requested';
    IF @@ROWCOUNT<>1 THROW 52001,'Booking is not in Requested state.',1;
    COMMIT;
  END TRY BEGIN CATCH IF @@TRANCOUNT>0 ROLLBACK; THROW; END CATCH;
END;
GO
