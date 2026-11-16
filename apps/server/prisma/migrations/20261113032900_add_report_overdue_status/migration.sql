-- AlterTable
-- 放在 message_send_count 之後，讓 create_id／create_time／update_id／update_time 維持為最後四欄。
ALTER TABLE `project_reports` ADD COLUMN `overdue_status` BOOLEAN NOT NULL DEFAULT false AFTER `message_send_count`;
