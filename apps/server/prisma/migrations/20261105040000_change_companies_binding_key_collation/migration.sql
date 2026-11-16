-- AlterTable
-- 讓資料庫區分只差大小寫的公司綁定憑證；這是統一定序的例外，見 apps/server/docs/database.md。
ALTER TABLE `companies`
    MODIFY `binding_key` VARCHAR(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NULL;
