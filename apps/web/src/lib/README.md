# 共用技術能力

**文件狀態：草稿。** 2026-11-19 依已確認的 Web 清洗決策整理，待核准；既有未決事項維持未決。

放置不含特定商業語意的共用能力，例如 HTTP Client、日期處理、格式轉換與通用驗證工具。

避免建立集中所有功能的 `utils.ts` 或 `helpers.ts`，應依責任拆分。

## 表單驗證

`validation/` 提供 next-intl 與 zod 的訊息對照；驗證與錯誤整理直接使用 zod 原生能力。使用方式見[驗證基礎接線]。

[驗證基礎接線]: ../../docs/setup/validation.md

## 操作回饋

`feedback/` 提供 Client Component 使用的 `useSubmission` 與 `useToast`。提交鎖使用局部 React 狀態；Toast 使用既有 Redux，且不持久化。用法與元件接入見[操作回饋使用說明]。

[操作回饋使用說明]: ./feedback/README.md
