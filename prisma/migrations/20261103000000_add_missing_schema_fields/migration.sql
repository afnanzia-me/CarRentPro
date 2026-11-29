BEGIN TRY

BEGIN TRAN;

-- AlterTable
ALTER TABLE [dbo].[Bookings] ADD [depositReturned] BIT NOT NULL CONSTRAINT [Bookings_depositReturned_df] DEFAULT 0,
[securityDeposit] DECIMAL(10,2);

-- AlterTable
ALTER TABLE [dbo].[Customers] ADD [blacklistNote] NVARCHAR(1000),
[isBlacklisted] BIT NOT NULL CONSTRAINT [Customers_isBlacklisted_df] DEFAULT 0;

-- AlterTable
ALTER TABLE [dbo].[Returns] ADD [damageCharge] DECIMAL(10,2) CONSTRAINT [Returns_damageCharge_df] DEFAULT 0,
[fuelLevelIn] NVARCHAR(1000),
[fuelLevelOut] NVARCHAR(1000) CONSTRAINT [Returns_fuelLevelOut_df] DEFAULT 'Full',
[odometerIn] INT,
[odometerOut] INT;

-- AlterTable
ALTER TABLE [dbo].[Vehicles] ADD [fuelType] NVARCHAR(1000) CONSTRAINT [Vehicles_fuelType_df] DEFAULT 'Petrol',
[insuranceExpiry] DATETIME2,
[registrationExpiry] DATETIME2;

-- CreateTable
CREATE TABLE [dbo].[BookingLogs] (
    [id] INT NOT NULL IDENTITY(1,1),
    [bookingId] INT NOT NULL,
    [action] NVARCHAR(1000) NOT NULL,
    [detail] NVARCHAR(1000),
    [userId] INT,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [BookingLogs_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [BookingLogs_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- AddForeignKey
ALTER TABLE [dbo].[BookingLogs] ADD CONSTRAINT [BookingLogs_bookingId_fkey] FOREIGN KEY ([bookingId]) REFERENCES [dbo].[Bookings]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH

