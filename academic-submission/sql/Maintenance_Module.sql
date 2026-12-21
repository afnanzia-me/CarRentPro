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

-- Record-changing examples: canonical scheduling and fitness inspection procedures.
DECLARE @RunChanges bit=0,@VehicleId int=NULL,@RepairRequestId int=NULL,@ProviderId int=NULL,
 @MaintenanceEmployeeId int=NULL,@Start datetime2=DATEADD(day,7,SYSUTCDATETIME()),@End datetime2=DATEADD(day,8,SYSUTCDATETIME()),@WorkOrderId int=NULL;
IF @RunChanges=1
BEGIN
  EXEC dbo.usp_ScheduleMaintenance @VehicleId,@RepairRequestId,@ProviderId,@MaintenanceEmployeeId,@Start,@End,0,NULL;
  EXEC dbo.usp_RecordMaintenanceInspection @VehicleId,NULL,@WorkOrderId,'Fitness',@MaintenanceEmployeeId,NULL,NULL,'Pass',N'Checklist completed in SSMS demonstration';
END;
GO
