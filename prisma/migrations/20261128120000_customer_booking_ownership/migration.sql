ALTER TABLE dbo.Bookings DROP CONSTRAINT Bookings_processedById_fkey;
ALTER TABLE dbo.Bookings ALTER COLUMN processedById INT NULL;
ALTER TABLE dbo.Bookings ADD CONSTRAINT Bookings_processedById_fkey FOREIGN KEY(processedById) REFERENCES dbo.Employees(id);
