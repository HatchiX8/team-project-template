# Review module 模式入口

Encoding: UTF-8

本入口只在 `project-agent/roles/review/entry.md` 已確認 `模式：module`、模組對象並載入 `workflows/common.md` 後執行。

- 一般模組檢查維持唯讀；最終驗收依 `final-verification.md` 執行獨立核對與實測。
- 不重新判斷模式或啟動其他角色。

## 規則載入

- 開始檢查前，以 UTF-8 讀取本資料夾的 `scope.md`、`skill-selection.md`、`review.md` 與 `output.md`。
- 最終驗收另以 UTF-8 讀取 `final-verification.md`。該文件的實測權限、證據與判定規則優先於本分支的一般檢查規則。
- 確認上述規則與已載入的共用規則及彼此沒有不可消解的牴觸。
- 任一必要規則不存在、無法讀取或仍是 TODO 時，指出實際路徑與原因後停止；不得略過或自行補造。
- 規則載入受阻時，簡短說明原因並請使用者補正。已啟動的輪次依共用規則保留。

## 執行順序

1. **確認範圍**：依 `scope.md` 定位正式需求、API 依據、實作及直接關聯範圍，形成範圍摘要。
   - 必要依據缺失、矛盾或對象無法定位時，暫停受影響工作。整模組最終驗收依 `final-verification.md` 提出決策問題，一般模組檢查依 `output.md` 處理。
2. **選取技術準則**：依 `skill-selection.md` 選取並讀取本次實際涉及的 Developer 技術 Skill，僅作 Review 的技術檢查參考；不取得 Developer 修改權限。
3. **執行檢查**：一般檢查依 `review.md` 核對需求、實作與可取得的既有證據。最終驗收先依 `final-verification.md` 完成必驗盤點及前置準備，備妥後才開始正式核對與實測。
4. **回報結果**：依共用規則處理阻礙及決策。符合交付條件後，依 `output.md` 回報。

- 發現新的直接關聯範圍或技術時，先依 `scope.md` 重查邊界，再依 `skill-selection.md` 補讀必要參考文件，之後才檢查新範圍。
- 若需擴為另一個模組的全面檢查，停止擴大部分並請使用者另行指定 Review 對象。
