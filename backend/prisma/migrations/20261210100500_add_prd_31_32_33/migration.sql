-- AlterTable
ALTER TABLE `auditlog` ADD COLUMN `fromStatus` VARCHAR(191) NULL,
    ADD COLUMN `note` TEXT NULL,
    ADD COLUMN `toStatus` VARCHAR(191) NULL,
    ADD COLUMN `weddingId` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `tenant` ADD COLUMN `address` TEXT NULL,
    ADD COLUMN `brandAccentColor` VARCHAR(191) NULL DEFAULT '#C59B27',
    ADD COLUMN `brandFont` VARCHAR(191) NULL DEFAULT 'Playfair Display',
    ADD COLUMN `brandPrimaryColor` VARCHAR(191) NULL DEFAULT '#4A0E1C',
    ADD COLUMN `brandTagline` VARCHAR(191) NULL,
    ADD COLUMN `websiteUrl` VARCHAR(191) NULL,
    MODIFY `logoUrl` TEXT NULL;

-- AlterTable
ALTER TABLE `wedding` ADD COLUMN `brideFamily` TEXT NULL,
    ADD COLUMN `bridePhoto` TEXT NULL,
    ADD COLUMN `description` TEXT NULL,
    ADD COLUMN `fontFamily` VARCHAR(191) NULL DEFAULT 'Playfair Display',
    ADD COLUMN `groomFamily` TEXT NULL,
    ADD COLUMN `groomPhoto` TEXT NULL,
    ADD COLUMN `logoUrl` TEXT NULL,
    ADD COLUMN `primaryColor` VARCHAR(191) NULL DEFAULT '#4A0E1C',
    ADD COLUMN `primaryContactEmail` VARCHAR(191) NULL,
    ADD COLUMN `primaryContactName` VARCHAR(191) NULL,
    ADD COLUMN `primaryContactPhone` VARCHAR(191) NULL,
    ADD COLUMN `secondaryColor` VARCHAR(191) NULL DEFAULT '#C59B27',
    ADD COLUMN `theme` VARCHAR(191) NULL DEFAULT 'ROYAL_MARATHI',
    ADD COLUMN `venueAddress` TEXT NULL,
    ADD COLUMN `venueName` VARCHAR(191) NULL,
    ADD COLUMN `weddingEndDate` DATETIME(3) NULL,
    MODIFY `coverImage` TEXT NULL;

-- CreateIndex
CREATE INDEX `AuditLog_weddingId_idx` ON `AuditLog`(`weddingId`);

-- AddForeignKey
ALTER TABLE `AuditLog` ADD CONSTRAINT `AuditLog_weddingId_fkey` FOREIGN KEY (`weddingId`) REFERENCES `Wedding`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
