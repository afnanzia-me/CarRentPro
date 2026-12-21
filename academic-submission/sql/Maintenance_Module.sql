/* CarRentPro Maintenance module. Read-only by default; canonical procedures are used for writes. */
USE [CarRentalDB];
GO
SET NOCOUNT ON;

-- 1. Fleet condition: physical status, fitness and service reminders.
SELECT v.id,v.registrationNumber,v.make,v.model,v.status physicalStatus,v.fitnessStatus,v.currentOdometer,
       MAX(mr.completedDate) lastService,MAX(mr.nextServiceDate) nextServiceDate,MAX(mr.nextServiceOdometer) nextServiceOdometer
FROM dbo.Vehicles v LEFT JOIN dbo.MaintenanceRecords mr ON mr.vehicleId=v.id
GROUP BY v.id,v.registrationNumber,v.make,v.model,v.status,v.fitnessStatus,v.currentOdometer ORDER BY v.registrationNumber;

-- 2. Open repair requests, including driver/customer incidents.
SELECT rr.id,v.registrationNumber,b.bookingCode,i.[type] incidentType,rr.priority,rr.description,rr.status,rr.createdAt
FROM dbo.RepairRequests rr JOIN dbo.Vehicles v ON v.id=rr.vehicleId
LEFT JOIN dbo.Bookings b ON b.id=rr.bookingId LEFT JOIN dbo.Incidents i ON i.id=rr.incidentId
WHERE rr.status IN('Open','Triaged','WorkOrderCreated') ORDER BY CASE rr.priority WHEN 'Emergency' THEN 1 WHEN 'High' THEN 2 ELSE 3 END,rr.createdAt;

-- 3. Work orders, assigned technician/provider and calculated cost.
SELECT wo.id,v.registrationNumber,e.fullName technician,sp.name provider,wo.scheduledStart,wo.scheduledEnd,wo.status,
       wo.laborCost,ISNULL(SUM(wp.quantityUsed*wp.unitCostSnapshot),0) partsCost,
       wo.laborCost+ISNULL(SUM(wp.quantityUsed*wp.unitCostSnapshot),0) totalCost
FROM dbo.WorkOrders wo JOIN dbo.Vehicles v ON v.id=wo.vehicleId JOIN dbo.Employees e ON e.id=wo.assignedMaintenanceEmployeeId
LEFT JOIN dbo.ServiceProviders sp ON sp.id=wo.providerId LEFT JOIN dbo.WorkOrderParts wp ON wp.workOrderId=wo.id
GROUP BY wo.id,v.registrationNumber,e.fullName,sp.name,wo.scheduledStart,wo.scheduledEnd,wo.status,wo.laborCost ORDER BY wo.scheduledStart DESC;

-- 4. Inspection history and failed-inspection/rework queue.
SELECT i.id,v.registrationNumber,i.inspectionType,i.conditionResult,i.odometer,i.fuelLevel,e.fullName inspector,i.inspectedAt,i.notes
FROM dbo.Inspections i JOIN dbo.Vehicles v ON v.id=i.vehicleId JOIN dbo.Employees e ON e.id=i.inspectorEmployeeId
ORDER BY i.inspectedAt DESC;
SELECT wo.id,v.registrationNumber,wo.status,wo.fitnessDecision FROM dbo.WorkOrders wo JOIN dbo.Vehicles v ON v.id=wo.vehicleId
WHERE wo.status IN('AwaitingInspection','Rework') OR wo.fitnessDecision='Unfit';

-- 5. Service providers, parts catalogue/usage and service history.
SELECT id,name,phone,email,address,referenceNumber,isActive FROM dbo.ServiceProviders ORDER BY name;
SELECT p.sku,p.name,p.unit,p.currentReferenceCost,wp.workOrderId,wp.quantityUsed,wp.unitCostSnapshot
FROM dbo.Parts p LEFT JOIN dbo.WorkOrderParts wp ON wp.partId=p.id ORDER BY p.name,wp.workOrderId;
SELECT mr.id,v.registrationNumber,mr.maintenanceType,mr.completedDate,mr.cost,mr.odometer,mr.fitnessResult,mr.nextServiceDate
FROM dbo.MaintenanceRecords mr JOIN dbo.Vehicles v ON v.id=mr.vehicleId ORDER BY mr.scheduledDate DESC;

-- Record-changing demonstrations are deliberately separate lifecycle operations.
DECLARE @RunSchedule bit=0,@RunInspection bit=0,@VehicleId int=NULL,@RepairRequestId int=NULL,@ProviderId int=NULL,
 @MaintenanceEmployeeId int=NULL,@Start datetime2=DATEADD(day,7,SYSUTCDATETIME()),@End datetime2=DATEADD(day,8,SYSUTCDATETIME()),@WorkOrderId int=NULL;

IF @RunSchedule=1 OR @RunInspection=1
  IF DB_NAME()<>'CarRentalDB_Phase1_Test' THROW 52300,'Maintenance demonstrations are restricted to CarRentalDB_Phase1_Test.',1;

-- Operation A: schedule work. Note the returned work-order ID, then progress it to AwaitingInspection separately.
IF @RunSchedule=1
BEGIN
  IF @VehicleId IS NULL OR @MaintenanceEmployeeId IS NULL THROW 52301,'Supply vehicle and maintenance employee IDs.',1;
  EXEC dbo.usp_ScheduleMaintenance @VehicleId,@RepairRequestId,@ProviderId,@MaintenanceEmployeeId,@Start,@End,0,NULL;
END;

-- Operation B: inspect an existing work order only after its status is AwaitingInspection.
IF @RunInspection=1
BEGIN
  DECLARE @InspectionVehicleId int=(SELECT vehicleId FROM dbo.WorkOrders WHERE id=@WorkOrderId AND status='AwaitingInspection');
  IF @InspectionVehicleId IS NULL OR @MaintenanceEmployeeId IS NULL THROW 52302,'Supply an AwaitingInspection work-order ID and inspector ID.',1;
  EXEC dbo.usp_RecordMaintenanceInspection @InspectionVehicleId,NULL,@WorkOrderId,'Service',@MaintenanceEmployeeId,NULL,NULL,'Pass',N'Checklist completed in SSMS demonstration';
END;
GO
