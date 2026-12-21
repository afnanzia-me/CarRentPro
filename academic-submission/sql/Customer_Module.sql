/* CarRentPro Customer module. Set @CustomerId/@UserId to an existing owner.
   Read-only by default; DML examples are guarded by @RunChanges. */
USE [CarRentalDB];
GO
SET NOCOUNT ON;
DECLARE @CustomerId int=(SELECT TOP(1) id FROM dbo.Customers ORDER BY id),
        @UserId int=(SELECT TOP(1) id FROM dbo.Users WHERE customerId=(SELECT TOP(1) id FROM dbo.Customers ORDER BY id)),
        @Pickup datetime2=DATEADD(day,7,SYSUTCDATETIME()),@Return datetime2=DATEADD(day,10,SYSUTCDATETIME());

-- 1. Profile and verification state.
SELECT c.id,c.fullName,c.email,c.phone,c.address,c.licenseNumber,c.licenseExpiry,c.verificationStatus,u.username,u.isActive
FROM dbo.Customers c LEFT JOIN dbo.Users u ON u.customerId=c.id WHERE c.id=@CustomerId;

-- 2a. Catalogue scheduling availability: may include PendingInspection vehicles for future planning.
EXEC dbo.usp_CheckVehicleAvailability @StartDate=@Pickup,@EndDate=@Return,@Category=NULL,@MaxRate=NULL;

-- 2b. Booking eligibility is stricter: Fit, safe physical state, and no canonical/legacy conflicts.
SELECT v.id,v.registrationNumber,v.make,v.model,v.[year],v.dailyRate,v.status,v.fitnessStatus,br.name branchName
FROM dbo.Vehicles v JOIN dbo.Branches br ON br.id=v.branchId
WHERE v.fitnessStatus='Fit' AND v.status NOT IN('Retired','OutOfService')
 AND NOT EXISTS(SELECT 1 FROM dbo.Bookings b WHERE b.vehicleId=v.id
   AND b.status IN('Requested','Approved','DriverPending','ReadyForCheckout','CheckedOut','ReturnPending','Confirmed','Unconfirmed')
   AND b.startDate<@Return AND b.endDate>@Pickup)
 AND NOT EXISTS(SELECT 1 FROM dbo.WorkOrders w WHERE w.vehicleId=v.id
   AND w.status IN('Scheduled','InProgress','AwaitingInspection','Rework') AND w.scheduledStart<@Return AND w.scheduledEnd>@Pickup)
ORDER BY v.dailyRate;

-- 3. Booking history with pickup/return branches and current status.
SELECT b.id,b.bookingCode,v.make,v.model,v.registrationNumber,b.rentalMode,b.startDate,b.endDate,
       pb.name pickupBranch,rb.name returnBranch,b.totalAmount,b.securityDeposit,b.status
FROM dbo.Bookings b JOIN dbo.Vehicles v ON v.id=b.vehicleId
LEFT JOIN dbo.Branches pb ON pb.id=b.pickupBranchId LEFT JOIN dbo.Branches rb ON rb.id=b.returnBranchId
WHERE b.customerId=@CustomerId ORDER BY b.createdAt DESC;

-- 4. Active rentals and return state.
SELECT b.bookingCode,v.registrationNumber,b.startDate,b.endDate,b.status,r.actualReturnDate,r.returnStatus
FROM dbo.Bookings b JOIN dbo.Vehicles v ON v.id=b.vehicleId LEFT JOIN dbo.Returns r ON r.bookingId=b.id
WHERE b.customerId=@CustomerId AND b.status IN('CheckedOut','ReturnPending');

-- 5. Payments, verified receipts, refunds and refundable deposit balance.
SELECT b.bookingCode,pt.id transactionId,pt.[type],pt.amount,pt.method,pt.status,pt.receiptNumber,pt.createdAt
FROM dbo.Bookings b JOIN dbo.Payments p ON p.bookingId=b.id JOIN dbo.PaymentTransactions pt ON pt.paymentId=p.id
WHERE b.customerId=@CustomerId ORDER BY pt.createdAt DESC;

SELECT b.bookingCode,
 SUM(CASE WHEN pt.status='Verified' AND pt.[type]='DepositCollection' THEN pt.amount WHEN pt.status='Verified' AND pt.[type] IN('DepositDeduction','DepositRefund') THEN -pt.amount ELSE 0 END) remainingDeposit,
 SUM(CASE WHEN pt.status='Verified' AND pt.[type]='Refund' THEN pt.amount ELSE 0 END) refundedAmount
FROM dbo.Bookings b JOIN dbo.Payments p ON p.bookingId=b.id LEFT JOIN dbo.PaymentTransactions pt ON pt.paymentId=p.id
WHERE b.customerId=@CustomerId GROUP BY b.bookingCode;

-- 6. Cancellation requests, feedback and personal notifications.
SELECT cr.id,b.bookingCode,cr.reason,cr.status,cr.createdAt FROM dbo.CancellationRequests cr
JOIN dbo.Bookings b ON b.id=cr.bookingId WHERE b.customerId=@CustomerId ORDER BY cr.createdAt DESC;
SELECT f.bookingId,f.vehicleRating,f.driverRating,f.comment,f.moderationStatus FROM dbo.Feedback f
JOIN dbo.Bookings b ON b.id=f.bookingId WHERE b.customerId=@CustomerId;
SELECT TOP(50) title,message,[type],isRead,createdAt FROM dbo.Notifications WHERE userId=@UserId ORDER BY createdAt DESC;

-- Record-changing examples: customer-owned cancellation request and feedback.
DECLARE @RunChanges bit=0,@BookingId int=NULL;
IF @RunChanges=1
BEGIN
  IF DB_NAME()<>'CarRentalDB_Phase1_Test' THROW 52101,'Record-changing demonstrations are restricted to CarRentalDB_Phase1_Test.',1;
  IF @BookingId IS NULL OR NOT EXISTS(SELECT 1 FROM dbo.Bookings WHERE id=@BookingId AND customerId=@CustomerId)
    THROW 52100,'Supply a booking owned by this customer.',1;
  BEGIN TRY BEGIN TRAN;
    INSERT dbo.CancellationRequests(bookingId,requestedByUserId,reason,status)
    SELECT @BookingId,@UserId,N'Customer requested cancellation','Pending'
    WHERE NOT EXISTS(SELECT 1 FROM dbo.CancellationRequests WHERE bookingId=@BookingId AND status='Pending');
    -- Feedback is allowed only after completion and only once.
    INSERT dbo.Feedback(bookingId,vehicleRating,comment)
    SELECT @BookingId,5,N'Academic SQL demonstration' WHERE EXISTS(SELECT 1 FROM dbo.Bookings WHERE id=@BookingId AND customerId=@CustomerId AND status='Completed')
      AND NOT EXISTS(SELECT 1 FROM dbo.Feedback WHERE bookingId=@BookingId);
    COMMIT;
  END TRY BEGIN CATCH IF @@TRANCOUNT>0 ROLLBACK; THROW; END CATCH;
END;
GO
