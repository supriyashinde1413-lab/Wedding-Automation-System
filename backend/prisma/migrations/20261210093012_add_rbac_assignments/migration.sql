-- AlterTable
ALTER TABLE `tenant` ADD COLUMN `maxGuestsPerWedding` INTEGER NOT NULL DEFAULT 1000,
    ADD COLUMN `maxWeddings` INTEGER NOT NULL DEFAULT 25,
    ADD COLUMN `planTier` VARCHAR(191) NOT NULL DEFAULT 'STARTER',
    ADD COLUMN `subscriptionStatus` VARCHAR(191) NOT NULL DEFAULT 'ACTIVE',
    ADD COLUMN `supportNotes` TEXT NULL;

-- AlterTable
ALTER TABLE `user` ADD COLUMN `isPlatformAdmin` BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE `WeddingAssignment` (
    `id` VARCHAR(191) NOT NULL,
    `tenantId` VARCHAR(191) NOT NULL,
    `weddingId` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `canMessage` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `WeddingAssignment_tenantId_userId_idx`(`tenantId`, `userId`),
    INDEX `WeddingAssignment_userId_idx`(`userId`),
    UNIQUE INDEX `WeddingAssignment_weddingId_userId_key`(`weddingId`, `userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PlatformConfig` (
    `id` VARCHAR(191) NOT NULL DEFAULT 'default',
    `platformName` VARCHAR(191) NOT NULL DEFAULT 'AURA Wedding SaaS OS',
    `maintenanceMode` BOOLEAN NOT NULL DEFAULT false,
    `allowSelfRegistration` BOOLEAN NOT NULL DEFAULT true,
    `defaultPlanTier` VARCHAR(191) NOT NULL DEFAULT 'STARTER',
    `supportEmail` VARCHAR(191) NOT NULL DEFAULT 'support@aura-weddings.local',
    `announcementBanner` TEXT NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `WeddingAssignment` ADD CONSTRAINT `WeddingAssignment_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `Tenant`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `WeddingAssignment` ADD CONSTRAINT `WeddingAssignment_weddingId_fkey` FOREIGN KEY (`weddingId`) REFERENCES `Wedding`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `WeddingAssignment` ADD CONSTRAINT `WeddingAssignment_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
