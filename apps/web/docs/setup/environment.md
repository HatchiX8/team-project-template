# Web 環境設定

> **文件狀態：草稿。** 2026-11-18 依本聊天已確認的清洗決策修訂，待工程師核准。本文描述清洗後目標；程式、設定與資料庫尚未依本文變更。

說明清洗後環境檔與代理，適用 apps/web 範例與 next.config.ts。

Development 從範例建立 .env.development，已有檔案只合併。API_PROXY_TARGET 預設 http://localhost:9995；/api/* 轉送，不含 /health。Test／Production 不開此代理，Production 由 Nginx 同源分流。

移除 LIFF、LINE 好友網址、LINE 語言偵測及 ngrok 來源設定；不保留舊網域或 tunnel 準備要求。Server 憑證不得放入 NEXT_PUBLIC。

完整變數依 [環境設定]。本輪尚未改寫設定或範例。

[環境設定]: ../../../../docs/project/environments.md
