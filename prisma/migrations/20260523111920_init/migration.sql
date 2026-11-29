BEGIN TRY

BEGIN TRAN;

-- CreateTable
CREATE TABLE [dbo].[Users] (
    [id] INT NOT NULL IDENTITY(1,1),
    [username] NVARCHAR(1000) NOT NULL,
    [email] NVARCHAR(1000) NOT NULL,
    [password] NVARCHAR(1000) NOT NULL,
    [isActive] BIT NOT NULL CONSTRAINT [Users_isActive_df] DEFAULT 1,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Users_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    [roleId] INT NOT NULL,
    CONSTRAINT [Users_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Users_username_key] UNIQUE NONCLUSTERED ([username]),
    CONSTRAINT [Users_email_key] UNIQUE NONCLUSTERED ([email])
);

-- CreateTable
CREATE TABLE [dbo].[Roles] (
    [id] INT NOT NULL IDENTITY(1,1),
    [name] NVARCHAR(1000) NOT NULL,
    [description] NVARCHAR(1000),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Roles_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [Roles_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Roles_name_key] UNIQUE NONCLUSTERED ([name])
);

-- CreateTable
CREATE TABLE [dbo].[Permissions] (
    [id] INT NOT NULL IDENTITY(1,1),
    [name] NVARCHAR(1000) NOT NULL,
    [module] NVARCHAR(1000) NOT NULL,
    [description] NVARCHAR(1000),
    CONSTRAINT [Permissions_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Permissions_name_key] UNIQUE NONCLUSTERED ([name])
);

-- CreateTable
CREATE TABLE [dbo].[RolePermissions] (
    [roleId] INT NOT NULL,
    [permissionId] INT NOT NULL,
    CONSTRAINT [RolePermissions_pkey] PRIMARY KEY CLUSTERED ([roleId],[permissionId])
);

-- CreateTable
CREATE TABLE [dbo].[Branches] (
    [id] INT NOT NULL IDENTITY(1,1),
    [name] NVARCHAR(1000) NOT NULL,
    [city] NVARCHAR(1000) NOT NULL,
    [address] NVARCHAR(1000) NOT NULL,
    [phone] NVARCHAR(1000),
    [isActive] BIT NOT NULL CONSTRAINT [Branches_isActive_df] DEFAULT 1,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Branches_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [Branches_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[Customers] (
    [id] INT NOT NULL IDENTITY(1,1),
    [fullName] NVARCHAR(1000) NOT NULL,
    [cnic] NVARCHAR(1000) NOT NULL,
    [email] NVARCHAR(1000),
    [phone] NVARCHAR(1000) NOT NULL,
    [address] NVARCHAR(1000),
    [licenseNumber] NVARCHAR(1000) NOT NULL,
    [licenseExpiry] DATETIME2 NOT NULL,
    [notes] NVARCHAR(1000),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Customers_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [Customers_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Customers_cnic_key] UNIQUE NONCLUSTERED ([cnic])
);

-- CreateTable
CREATE TABLE [dbo].[Vehicles] (
    [id] INT NOT NULL IDENTITY(1,1),
    [registrationNumber] NVARCHAR(1000) NOT NULL,
    [make] NVARCHAR(1000) NOT NULL,
    [model] NVARCHAR(1000) NOT NULL,
    [year] INT NOT NULL,
    [color] NVARCHAR(1000) NOT NULL,
    [category] NVARCHAR(1000) NOT NULL,
    [dailyRate] DECIMAL(10,2) NOT NULL,
    [status] NVARCHAR(1000) NOT NULL CONSTRAINT [Vehicles_status_df] DEFAULT 'Available',
    [imageUrl] NVARCHAR(1000),
    [notes] NVARCHAR(1000),
    [branchId] INT NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Vehicles_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [Vehicles_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Vehicles_registrationNumber_key] UNIQUE NONCLUSTERED ([registrationNumber])
);

-- CreateTable
CREATE TABLE [dbo].[Employees] (
    [id] INT NOT NULL IDENTITY(1,1),
    [fullName] NVARCHAR(1000) NOT NULL,
    [cnic] NVARCHAR(1000) NOT NULL,
    [email] NVARCHAR(1000),
    [phone] NVARCHAR(1000) NOT NULL,
    [hireDate] DATETIME2 NOT NULL,
    [isActive] BIT NOT NULL CONSTRAINT [Employees_isActive_df] DEFAULT 1,
    [roleId] INT NOT NULL,
    [branchId] INT NOT NULL,
    [userId] INT NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Employees_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [Employees_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Employees_cnic_key] UNIQUE NONCLUSTERED ([cnic]),
    CONSTRAINT [Employees_userId_key] UNIQUE NONCLUSTERED ([userId])
);

-- CreateTable
CREATE TABLE [dbo].[Bookings] (
    [id] INT NOT NULL IDENTITY(1,1),
    [bookingCode] NVARCHAR(1000) NOT NULL,
    [customerId] INT NOT NULL,
    [vehicleId] INT NOT NULL,
    [startDate] DATETIME2 NOT NULL,
    [endDate] DATETIME2 NOT NULL,
    [totalDays] INT NOT NULL,
    [totalAmount] DECIMAL(10,2) NOT NULL,
    [status] NVARCHAR(1000) NOT NULL CONSTRAINT [Bookings_status_df] DEFAULT 'Unconfirmed',
    [notes] NVARCHAR(1000),
    [processedById] INT NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Bookings_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [Bookings_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Bookings_bookingCode_key] UNIQUE NONCLUSTERED ([bookingCode])
);

-- CreateTable
CREATE TABLE [dbo].[Returns] (
    [id] INT NOT NULL IDENTITY(1,1),
    [bookingId] INT NOT NULL,
    [actualReturnDate] DATETIME2 NOT NULL,
    [lateDays] INT NOT NULL CONSTRAINT [Returns_lateDays_df] DEFAULT 0,
    [lateFee] DECIMAL(10,2) NOT NULL CONSTRAINT [Returns_lateFee_df] DEFAULT 0,
    [vehicleCondition] NVARCHAR(1000) NOT NULL,
    [notes] NVARCHAR(1000),
    [processedById] INT NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Returns_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [Returns_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Returns_bookingId_key] UNIQUE NONCLUSTERED ([bookingId])
);

-- CreateTable
CREATE TABLE [dbo].[Payments] (
    [id] INT NOT NULL IDENTITY(1,1),
    [bookingId] INT NOT NULL,
    [amountPaid] DECIMAL(10,2) NOT NULL,
    [paymentMethod] NVARCHAR(1000) NOT NULL,
    [status] NVARCHAR(1000) NOT NULL CONSTRAINT [Payments_status_df] DEFAULT 'Unpaid',
    [paymentDate] DATETIME2,
    [receivedById] INT NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Payments_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [Payments_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Payments_bookingId_key] UNIQUE NONCLUSTERED ([bookingId])
);

-- CreateTable
CREATE TABLE [dbo].[MaintenanceRecords] (
    [id] INT NOT NULL IDENTITY(1,1),
    [vehicleId] INT NOT NULL,
    [maintenanceType] NVARCHAR(1000) NOT NULL,
    [scheduledDate] DATETIME2 NOT NULL,
    [completedDate] DATETIME2,
    [cost] DECIMAL(10,2),
    [notes] NVARCHAR(1000),
    [status] NVARCHAR(1000) NOT NULL CONSTRAINT [MaintenanceRecords_status_df] DEFAULT 'Scheduled',
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [MaintenanceRecords_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [MaintenanceRecords_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[Expenses] (
    [id] INT NOT NULL IDENTITY(1,1),
    [expenseType] NVARCHAR(1000) NOT NULL,
    [description] NVARCHAR(1000),
    [amount] DECIMAL(10,2) NOT NULL,
    [expenseDate] DATETIME2 NOT NULL,
    [branchId] INT NOT NULL,
    [recordedById] INT NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Expenses_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [Expenses_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[Notifications] (
    [id] INT NOT NULL IDENTITY(1,1),
    [title] NVARCHAR(1000) NOT NULL,
    [message] NVARCHAR(1000) NOT NULL,
    [type] NVARCHAR(1000) NOT NULL,
    [isRead] BIT NOT NULL CONSTRAINT [Notifications_isRead_df] DEFAULT 0,
    [link] NVARCHAR(1000),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Notifications_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [Notifications_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- AddForeignKey
ALTER TABLE [dbo].[Users] ADD CONSTRAINT [Users_roleId_fkey] FOREIGN KEY ([roleId]) REFERENCES [dbo].[Roles]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[RolePermissions] ADD CONSTRAINT [RolePermissions_roleId_fkey] FOREIGN KEY ([roleId]) REFERENCES [dbo].[Roles]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[RolePermissions] ADD CONSTRAINT [RolePermissions_permissionId_fkey] FOREIGN KEY ([permissionId]) REFERENCES [dbo].[Permissions]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[Vehicles] ADD CONSTRAINT [Vehicles_branchId_fkey] FOREIGN KEY ([branchId]) REFERENCES [dbo].[Branches]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[Employees] ADD CONSTRAINT [Employees_roleId_fkey] FOREIGN KEY ([roleId]) REFERENCES [dbo].[Roles]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Employees] ADD CONSTRAINT [Employees_branchId_fkey] FOREIGN KEY ([branchId]) REFERENCES [dbo].[Branches]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Employees] ADD CONSTRAINT [Employees_userId_fkey] FOREIGN KEY ([userId]) REFERENCES [dbo].[Users]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Bookings] ADD CONSTRAINT [Bookings_customerId_fkey] FOREIGN KEY ([customerId]) REFERENCES [dbo].[Customers]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[Bookings] ADD CONSTRAINT [Bookings_vehicleId_fkey] FOREIGN KEY ([vehicleId]) REFERENCES [dbo].[Vehicles]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Bookings] ADD CONSTRAINT [Bookings_processedById_fkey] FOREIGN KEY ([processedById]) REFERENCES [dbo].[Employees]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Returns] ADD CONSTRAINT [Returns_bookingId_fkey] FOREIGN KEY ([bookingId]) REFERENCES [dbo].[Bookings]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Returns] ADD CONSTRAINT [Returns_processedById_fkey] FOREIGN KEY ([processedById]) REFERENCES [dbo].[Employees]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Payments] ADD CONSTRAINT [Payments_bookingId_fkey] FOREIGN KEY ([bookingId]) REFERENCES [dbo].[Bookings]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Payments] ADD CONSTRAINT [Payments_receivedById_fkey] FOREIGN KEY ([receivedById]) REFERENCES [dbo].[Employees]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[MaintenanceRecords] ADD CONSTRAINT [MaintenanceRecords_vehicleId_fkey] FOREIGN KEY ([vehicleId]) REFERENCES [dbo].[Vehicles]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[Expenses] ADD CONSTRAINT [Expenses_branchId_fkey] FOREIGN KEY ([branchId]) REFERENCES [dbo].[Branches]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Expenses] ADD CONSTRAINT [Expenses_recordedById_fkey] FOREIGN KEY ([recordedById]) REFERENCES [dbo].[Employees]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
