# 前端 HTTP Client

**文件狀態：草稿。** 2026-11-19 依已確認的 Web 清洗決策整理，待核准；既有未決事項維持未決。

規範保留的 axios、回應及授權擴充，適用 src/lib/http 與 src/types/api.ts。

## 傳輸與錯誤

沿用單一 axios、同源 /api、相對路徑檢查、回應拆封、HttpError 與取消。傳 /users 等路徑，不重複 /api，不接受完整網址或逃逸路徑。

Page／Feature API 層呼叫；泛型不代替執行期驗證。依 code 查語系，備援 error.UNKNOWN，不顯示原始例外。共用回應依 [共用規範]。

共用入口只保留 JSON 請求、授權、錯誤處理與取消請求；已移除 download、Blob 回應／錯誤解析，以及 onUploadProgress／onDownloadProgress 設定。不提供檔案上傳、下載或匯出端點。

## 登入與換票擴充

保留 configureHttpAuth、getAccessToken、refreshAccessToken、onAuthFailed 回呼；未註冊不帶 token、不換票。lib 不讀 Store、不內建登入頁或換票網址。

- 有記憶體 token 時注入 Bearer，送出前不解析有效性。
- 只有 UNAUTHORIZED 觸發換票；同時多個請求共用一次進行中換票。
- 成功後取新 token，原請求重送一次；仍 UNAUTHORIZED 呼叫 onAuthFailed。
- REFRESH_TOKEN_INVALID 為擴充回呼的失效訊號，呼叫 onAuthFailed；沒有對應後端端點／底帳。
- 網路、500、429 等換票失敗保留登入狀態，回報呼叫端。
- 帶 Authorization 收到 ACCOUNT_DISABLED 時不換票，觸發登入失效回呼；移除公司及 LINE 專屬判斷。

不註冊假登入，不新增登入／換票 API，不持久化 token；導頁及續登由新專案接入。

[共用規範]: ../../../../docs/project/conventions.md
