-- 調整 project_reports 欄位順序，與 Prisma model 一致，讓 create_id／create_time／update_id／update_time 為最後四欄。
-- 先前的 migration 以 ADD COLUMN 新增 issue_reason、resolution_result、dispatch_desc，未指定位置而排在 update_time 之後。
-- 只調整位置；欄位定義（TEXT、可為 NULL）不變，既有資料保留。
ALTER TABLE `project_reports`
  MODIFY COLUMN `issue_reason` TEXT NULL AFTER `content`,
  MODIFY COLUMN `resolution_result` TEXT NULL AFTER `issue_reason`,
  MODIFY COLUMN `dispatch_desc` TEXT NULL AFTER `internal_reply`;
