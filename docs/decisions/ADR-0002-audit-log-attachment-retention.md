# ADR-0002：稽核 Log 與附件保留政策

## 狀態

已接受（2026-10-13）

## 背景與問題

`accessRecords` 與 `dataCleanup` 對稽核 Log 保留天數表述不一致（曾出現 90 天與「待確認」並存）。附件清理同屬 `dataCleanup` 執行範圍，亦需有明確保留期限，否則無法實作選取條件與排程。

本決策所稱「稽核 Log」指資料庫表 `login_records`、`api_request_records`；不含執行期檔案 Log（見 `apps/server/docs/logging.md`）。「附件」指 `report_attachments` 及其對應實體檔。

## 評估選項

| 選項 | 說明 |
| --- | --- |
| 90 天 | 較短保留，儲存成本低，排查窗口較窄 |
| 180 天 | 較長排查與稽核窗口，儲存成本較高 |
| 分對象不同天數 | Log 與附件各自訂天數，政策較複雜 |

## 取捨與理由

- 工程師決議稽核 Log 與附件目前採同一保留期限，避免兩套天數並行造成清理政策難維護。
- 以 180 天作為目前可執行的統一保留期限；日後若需分對象調整，應另開 ADR 修正。

## 最終決策

1. **稽核 Log**（`login_records`、`api_request_records`）保留 **180 天**；超過保留期限的資料由 [dataCleanup](../modules/dataCleanup/overview.md) 執行清理。
2. **附件**（`report_attachments` 及對應實體檔）保留 **180 天**；超過保留期限的資料由 dataCleanup 執行清理，且 DB 列與實體檔須一併處理（刪除順序與失敗補償仍可另訂實作細節）。
3. 本 ADR 記錄**現行**保留天數；模組文件應引用本決策（或後繼 ADR）的現行值。系統管理員可於執行時修改 Log／附件保留天數，但變更後**必須**同步修訂本 ADR 或另開後繼 ADR 取代，不得長期維持執行值與 ADR 不一致。變更操作順序與審核流程見 [dataCleanup permissions](../modules/dataCleanup/permissions.md)（細節仍待確認）。
4. 本決策不涵蓋 `binding_key` 等其他清理對象；該類對象仍依各擁有模組與後續決策。

## 後續影響

- 更新 `docs/modules/accessRecords/data-rules.md`：生命週期改為 180 天，並移除與 dataCleanup 保留天數對齊的待確認事項。
- 更新 `docs/modules/dataCleanup/data-rules.md`（及必要時 overview）：稽核 Log、附件改為引用本 ADR 的 180 天；並反映管理員可改執行時天數、須同步 ADR。
- 更新 `docs/modules/errorReports/data-rules.md`：附件逾齡清理引用本 ADR。
- 清理排程週期、軟刪／硬刪、與備份還原關係等實作細節，不因本 ADR 自動定案，仍由 dataCleanup 相關文件另述或待確認。
- 2026-10-13 補充：允許執行時修改天數並強制與 ADR 同步（工程師於 dataCleanup 權限討論定案）。
