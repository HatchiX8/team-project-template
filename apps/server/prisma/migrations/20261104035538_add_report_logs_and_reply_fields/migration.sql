-- AlterTable
ALTER TABLE `project_reports` ADD COLUMN `issue_reason` TEXT NULL,
    ADD COLUMN `resolution_result` TEXT NULL;

-- CreateTable
CREATE TABLE `report_logs` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `report_id` CHAR(36) NOT NULL,
    `type` ENUM('accept', 'dispatch', 'complete', 'reject') NOT NULL,
    `user_id` CHAR(36) NOT NULL,
    `create_id` CHAR(36) NOT NULL,
    `create_time` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `update_id` CHAR(36) NULL,
    `update_time` DATETIME(3) NULL,

    INDEX `report_logs_report_id_idx`(`report_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- AddForeignKey
ALTER TABLE `report_logs` ADD CONSTRAINT `report_logs_report_id_fkey` FOREIGN KEY (`report_id`) REFERENCES `project_reports`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `report_logs` ADD CONSTRAINT `report_logs_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
