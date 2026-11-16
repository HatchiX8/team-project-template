-- CreateTable
CREATE TABLE `api_request_records` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `ip` VARCHAR(45) NOT NULL,
    `user_id` CHAR(36) NULL,
    `route` VARCHAR(200) NOT NULL,
    `window_start` DATETIME(3) NOT NULL,
    `request_count` INTEGER NOT NULL,
    `create_id` CHAR(36) NOT NULL,
    `create_time` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `update_id` CHAR(36) NULL,
    `update_time` DATETIME(3) NULL,

    INDEX `api_request_records_ip_route_window_idx`(`ip`, `route`, `window_start`),
    INDEX `api_request_records_user_id_idx`(`user_id`),
    INDEX `api_request_records_window_start_idx`(`window_start`),
    UNIQUE INDEX `api_request_records_user_route_window_key`(`user_id`, `route`, `window_start`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `companies` (
    `id` CHAR(36) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `code` VARCHAR(50) NOT NULL,
    `binding_key` VARCHAR(50) NULL,
    `status` ENUM('pending', 'disabled', 'active') NOT NULL DEFAULT 'pending',
    `create_id` CHAR(36) NOT NULL,
    `create_time` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `update_id` CHAR(36) NULL,
    `update_time` DATETIME(3) NULL,

    UNIQUE INDEX `companies_name_key`(`name`),
    UNIQUE INDEX `companies_code_key`(`code`),
    UNIQUE INDEX `companies_binding_key_key`(`binding_key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `login_records` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `user_id` CHAR(36) NULL,
    `status` ENUM('success', 'failed') NOT NULL,
    `fail_reason` VARCHAR(255) NULL,
    `ip` VARCHAR(45) NULL,
    `user_agent` VARCHAR(500) NULL,
    `logged_in_at` DATETIME(3) NOT NULL,
    `create_id` CHAR(36) NOT NULL,
    `create_time` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `update_id` CHAR(36) NULL,
    `update_time` DATETIME(3) NULL,

    INDEX `login_records_user_id_idx`(`user_id`),
    INDEX `login_records_logged_in_at_idx`(`logged_in_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `project_equipments` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `project_id` CHAR(36) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `code` VARCHAR(50) NOT NULL,
    `type` ENUM('hardware', 'software') NOT NULL,
    `create_id` CHAR(36) NOT NULL,
    `create_time` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `update_id` CHAR(36) NULL,
    `update_time` DATETIME(3) NULL,

    INDEX `project_equipments_project_id_idx`(`project_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `project_members` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `project_id` CHAR(36) NOT NULL,
    `user_id` CHAR(36) NOT NULL,
    `type` ENUM('handler', 'backup', 'dispatcher') NOT NULL,
    `create_id` CHAR(36) NOT NULL,
    `create_time` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `update_id` CHAR(36) NULL,
    `update_time` DATETIME(3) NULL,

    INDEX `project_members_project_id_idx`(`project_id`),
    INDEX `project_members_user_id_idx`(`user_id`),
    UNIQUE INDEX `project_members_project_id_user_id_key`(`project_id`, `user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `project_reports` (
    `id` CHAR(36) NOT NULL,
    `code` VARCHAR(15) NOT NULL,
    `status` ENUM('pending', 'processing', 'completed') NOT NULL DEFAULT 'pending',
    `project_id` CHAR(36) NOT NULL,
    `equipment_id` INTEGER NOT NULL,
    `user_id` CHAR(36) NOT NULL,
    `accepter_id` CHAR(36) NULL,
    `content` TEXT NOT NULL,
    `internal_reply` TEXT NULL,
    `message_send_count` TINYINT NOT NULL DEFAULT 0,
    `is_tracked` BOOLEAN NOT NULL DEFAULT false,
    `complete_time` DATETIME(3) NULL,
    `reject_quota` TINYINT UNSIGNED NOT NULL DEFAULT 1,
    `reject_reason` TEXT NULL,
    `create_id` CHAR(36) NOT NULL,
    `create_time` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `update_id` CHAR(36) NULL,
    `update_time` DATETIME(3) NULL,

    UNIQUE INDEX `project_reports_code_key`(`code`),
    INDEX `project_reports_project_id_idx`(`project_id`),
    INDEX `project_reports_equipment_id_idx`(`equipment_id`),
    INDEX `project_reports_user_id_idx`(`user_id`),
    INDEX `project_reports_accepter_id_idx`(`accepter_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `projects` (
    `id` CHAR(36) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `code` VARCHAR(50) NOT NULL,
    `company_id` CHAR(36) NOT NULL,
    `manager_user_id` CHAR(36) NOT NULL,
    `status` ENUM('disabled', 'active') NOT NULL DEFAULT 'active',
    `description` TEXT NULL,
    `start_date` DATE NOT NULL,
    `end_date` DATE NULL,
    `create_id` CHAR(36) NOT NULL,
    `create_time` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `update_id` CHAR(36) NULL,
    `update_time` DATETIME(3) NULL,

    UNIQUE INDEX `projects_code_key`(`code`),
    INDEX `projects_company_id_idx`(`company_id`),
    INDEX `projects_manager_user_id_idx`(`manager_user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `refresh_tokens` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `user_id` CHAR(36) NOT NULL,
    `refresh_token` VARCHAR(255) NOT NULL,
    `expires_at` DATETIME(3) NOT NULL,
    `revoked_at` DATETIME(3) NULL,
    `create_id` CHAR(36) NOT NULL,
    `create_time` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `update_id` CHAR(36) NULL,
    `update_time` DATETIME(3) NULL,

    UNIQUE INDEX `refresh_tokens_refresh_token_key`(`refresh_token`),
    INDEX `refresh_tokens_user_id_idx`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `report_attachments` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `report_id` CHAR(36) NOT NULL,
    `original_name` VARCHAR(255) NOT NULL,
    `stored_name` VARCHAR(255) NOT NULL,
    `path` VARCHAR(500) NOT NULL,
    `mime_type` VARCHAR(100) NOT NULL,
    `size_bytes` BIGINT NOT NULL,
    `create_id` CHAR(36) NOT NULL,
    `create_time` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `update_id` CHAR(36) NULL,
    `update_time` DATETIME(3) NULL,

    INDEX `report_attachments_report_id_idx`(`report_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `roles` (
    `id` VARCHAR(30) NOT NULL,
    `name` VARCHAR(50) NOT NULL,
    `create_id` CHAR(36) NOT NULL,
    `create_time` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `update_id` CHAR(36) NULL,
    `update_time` DATETIME(3) NULL,

    UNIQUE INDEX `roles_name_key`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `users` (
    `id` CHAR(36) NOT NULL,
    `line_user_id` VARCHAR(64) NOT NULL,
    `company_id` CHAR(36) NULL,
    `name` VARCHAR(100) NOT NULL,
    `status` ENUM('disabled', 'active') NOT NULL DEFAULT 'active',
    `role_id` VARCHAR(30) NOT NULL,
    `create_id` CHAR(36) NOT NULL,
    `create_time` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `update_id` CHAR(36) NULL,
    `update_time` DATETIME(3) NULL,

    UNIQUE INDEX `users_line_user_id_key`(`line_user_id`),
    INDEX `users_company_id_idx`(`company_id`),
    INDEX `users_role_id_idx`(`role_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `vendor_tickets` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `report_id` CHAR(36) NOT NULL,
    `content` TEXT NOT NULL,
    `complete_time` DATETIME(3) NULL,
    `create_id` CHAR(36) NOT NULL,
    `create_time` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `update_id` CHAR(36) NULL,
    `update_time` DATETIME(3) NULL,

    UNIQUE INDEX `vendor_tickets_report_id_key`(`report_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- AddForeignKey
ALTER TABLE `login_records` ADD CONSTRAINT `login_records_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `project_equipments` ADD CONSTRAINT `project_equipments_project_id_fkey` FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `project_members` ADD CONSTRAINT `project_members_project_id_fkey` FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `project_members` ADD CONSTRAINT `project_members_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `project_reports` ADD CONSTRAINT `project_reports_project_id_fkey` FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `project_reports` ADD CONSTRAINT `project_reports_equipment_id_fkey` FOREIGN KEY (`equipment_id`) REFERENCES `project_equipments`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `project_reports` ADD CONSTRAINT `project_reports_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `project_reports` ADD CONSTRAINT `project_reports_accepter_id_fkey` FOREIGN KEY (`accepter_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `projects` ADD CONSTRAINT `projects_company_id_fkey` FOREIGN KEY (`company_id`) REFERENCES `companies`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `projects` ADD CONSTRAINT `projects_manager_user_id_fkey` FOREIGN KEY (`manager_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `refresh_tokens` ADD CONSTRAINT `refresh_tokens_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `report_attachments` ADD CONSTRAINT `report_attachments_report_id_fkey` FOREIGN KEY (`report_id`) REFERENCES `project_reports`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `users` ADD CONSTRAINT `users_company_id_fkey` FOREIGN KEY (`company_id`) REFERENCES `companies`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `users` ADD CONSTRAINT `users_role_id_fkey` FOREIGN KEY (`role_id`) REFERENCES `roles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `vendor_tickets` ADD CONSTRAINT `vendor_tickets_report_id_fkey` FOREIGN KEY (`report_id`) REFERENCES `project_reports`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
