-- CreateTable
CREATE TABLE `InvitationCampaign` (
    `id` VARCHAR(191) NOT NULL,
    `tenantId` VARCHAR(191) NOT NULL,
    `weddingId` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `channel` ENUM('EMAIL', 'WHATSAPP', 'SMS') NOT NULL DEFAULT 'EMAIL',
    `subject` VARCHAR(191) NULL,
    `message` TEXT NOT NULL,
    `targetGroup` VARCHAR(191) NOT NULL DEFAULT 'ALL',
    `status` ENUM('DRAFT', 'SCHEDULED', 'SENT') NOT NULL DEFAULT 'DRAFT',
    `sentCount` INTEGER NOT NULL DEFAULT 0,
    `openedCount` INTEGER NOT NULL DEFAULT 0,
    `scheduledAt` DATETIME(3) NULL,
    `sentAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `InvitationCampaign_tenantId_idx`(`tenantId`),
    INDEX `InvitationCampaign_weddingId_idx`(`weddingId`),
    INDEX `InvitationCampaign_tenantId_status_idx`(`tenantId`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `InvitationCampaign` ADD CONSTRAINT `InvitationCampaign_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `Tenant`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `InvitationCampaign` ADD CONSTRAINT `InvitationCampaign_weddingId_fkey` FOREIGN KEY (`weddingId`) REFERENCES `Wedding`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
