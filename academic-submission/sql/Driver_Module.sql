/* CarRentPro Driver module. Read-only by default. */
USE [CarRentalDB];
GO
SET NOCOUNT ON;
DECLARE @DriverEmployeeId int=(SELECT TOP(1) employeeId FROM dbo.DriverProfiles ORDER BY employeeId);
DECLARE @DriverUserId int=(SELECT userId FROM dbo.Employees WHERE id=@DriverEmployeeId);

-- 1. Driver profile, licence and current availability.
SELECT e.id,e.fullName,e.phone,dp.licenseNumber,dp.licenseExpiry,dp.availabilityStatus,
       dp.emergencyContactName,dp.emergencyContactPhone
FROM dbo.Employees e JOIN dbo.DriverProfiles dp ON dp.employeeId=e.id WHERE e.id=@DriverEmployeeId;

-- 2. Current assignments and duty schedule with customer and vehicle.
SELECT da.id assignmentId,b.bookingCode,c.fullName customerName,c.phone customerPhone,
       v.registrationNumber,v.make,v.model,da.plannedStart,da.plannedEnd,da.status
FROM dbo.DriverAssignments da JOIN dbo.Bookings b ON b.id=da.bookingId
JOIN dbo.Customers c ON c.id=b.customerId JOIN dbo.Vehicles v ON v.id=b.vehicleId
WHERE da.driverEmployeeId=@DriverEmployeeId AND da.status IN('Proposed','Accepted','InProgress')
ORDER BY da.plannedStart;

-- 3. Trip history and mileage travelled.
SELECT b.bookingCode,v.registrationNumber,da.actualStart,da.actualEnd,da.startMileage,da.endMileage,
       CASE WHEN da.endMileage>=da.startMileage THEN da.endMileage-da.startMileage END kilometres
FROM dbo.DriverAssignments da JOIN dbo.Bookings b ON b.id=da.bookingId JOIN dbo.Vehicles v ON v.id=b.vehicleId
WHERE da.driverEmployeeId=@DriverEmployeeId AND da.status='Completed' ORDER BY da.actualEnd DESC;

-- 4. Leave/unavailability requests and allocation conflicts.
SELECT id,startAt,endAt,[type],reason,status,requestedAt FROM dbo.DriverUnavailability
WHERE driverEmployeeId=@DriverEmployeeId ORDER BY startAt DESC;
SELECT da.id,da.plannedStart,da.plannedEnd,du.id leaveId,du.startAt,du.endAt
FROM dbo.DriverAssignments da JOIN dbo.DriverUnavailability du ON du.driverEmployeeId=da.driverEmployeeId
 AND da.plannedStart<du.endAt AND da.plannedEnd>du.startAt
WHERE da.driverEmployeeId=@DriverEmployeeId AND da.status IN('Proposed','Accepted','InProgress') AND du.status='Approved';

-- 5. Driver-reported incidents/faults and notifications.
SELECT i.id,b.bookingCode,i.[type],i.severity,i.description,i.occurredAt,i.status,rr.id repairRequestId
FROM dbo.Incidents i JOIN dbo.Bookings b ON b.id=i.bookingId LEFT JOIN dbo.RepairRequests rr ON rr.incidentId=i.id
WHERE i.reportedByUserId=@DriverUserId ORDER BY i.occurredAt DESC;
SELECT TOP(50) title,message,[type],isRead,createdAt FROM dbo.Notifications WHERE userId=@DriverUserId ORDER BY createdAt DESC;

-- Record-changing examples: leave request and serialized assignment acceptance.
DECLARE @RunChanges bit=0,@AssignmentId int=NULL,@LeaveStart datetime2=DATEADD(day,14,SYSUTCDATETIME()),@LeaveEnd datetime2=DATEADD(day,15,SYSUTCDATETIME());
IF @RunChanges=1
BEGIN
  IF DB_NAME()<>'CarRentalDB_Phase1_Test' THROW 52201,'Record-changing demonstrations are restricted to CarRentalDB_Phase1_Test.',1;
  BEGIN TRY BEGIN TRAN;
    INSERT dbo.DriverUnavailability(driverEmployeeId,startAt,endAt,[type],reason,status)
    VALUES(@DriverEmployeeId,@LeaveStart,@LeaveEnd,'Leave',N'Academic demonstration','Requested');
    UPDATE dbo.DriverAssignments SET status='Accepted',acceptedAt=SYSUTCDATETIME(),version=version+1,updatedAt=SYSUTCDATETIME()
    WHERE id=@AssignmentId AND driverEmployeeId=@DriverEmployeeId AND status='Proposed';
    IF @AssignmentId IS NOT NULL AND @@ROWCOUNT<>1 THROW 52200,'Assignment is not available to accept.',1;
    COMMIT;
  END TRY BEGIN CATCH IF @@TRANCOUNT>0 ROLLBACK; THROW; END CATCH;
END;
GO
