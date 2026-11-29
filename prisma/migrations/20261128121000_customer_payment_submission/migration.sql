ALTER TABLE dbo.Payments DROP CONSTRAINT Payments_receivedById_fkey;
ALTER TABLE dbo.Payments ALTER COLUMN receivedById INT NULL;
ALTER TABLE dbo.Payments ADD CONSTRAINT Payments_receivedById_fkey FOREIGN KEY(receivedById) REFERENCES dbo.Employees(id);
