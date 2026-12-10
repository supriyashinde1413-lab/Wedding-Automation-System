-- CreateTable
CREATE TABLE `Guest` (
    `id` VARCHAR(191) NOT NULL,
    `weddingId` VARCHAR(191) NOT NULL,
    `fullName` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NULL,
    `phone` VARCHAR(191) NULL,
    `guestGroup` VARCHAR(191) NOT NULL DEFAULT 'General',
    `rsvpStatus` ENUM('PENDING', 'ATTENDING', 'DECLINED') NOT NULL DEFAULT 'PENDING',
    `notes` VARCHAR(191) NULL,
    `plusOnes` INTEGER NOT NULL DEFAULT 0,
    `dietaryReq` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Guest_weddingId_idx`(`weddingId`),
    INDEX `Guest_weddingId_rsvpStatus_idx`(`weddingId`, `rsvpStatus`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Guest` ADD CONSTRAINT `Guest_weddingId_fkey` FOREIGN KEY (`weddingId`) REFERENCES `Wedding`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
