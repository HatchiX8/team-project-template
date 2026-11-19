# Web 環境設定

> **文件狀態：已核准。** 2026-11-19 工程師於本聊天確認修改建議並指示執行清洗，核准本輪修訂；原有未決事項維持未決。核准不代表實作驗證完成或授權操作資料庫。

說明清洗後環境檔與代理，適用 apps/web 範例與 next.config.ts。

Development 從範例建立 .env.development，已有檔案只合併。API_PROXY_TARGET 預設 http://localhost:9995；/api/* 轉送，不含 /health。Test／Production 不開此代理，Production 由 Nginx 同源分流。

移除 LIFF、LINE 好友網址、LINE 語言偵測及 ngrok 來源設定；不保留舊網域或 tunnel 準備要求。Server 憑證不得放入 NEXT_PUBLIC。

完整變數依 [環境設定]。設定及環境範例已依決策清洗；使用者實際 .env 檔未修改。

[環境設定]: ../../../../docs/project/environments.md
