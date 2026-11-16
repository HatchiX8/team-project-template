-- AlterTable
ALTER TABLE `project_reports` ADD COLUMN `dispatch_desc` TEXT NULL;

-- AlterTable
ALTER TABLE `report_logs` MODIFY `type` ENUM('create', 'accept', 'dispatch', 'complete', 'reject') NOT NULL;
