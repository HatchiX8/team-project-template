# OpenAPI 規格產生

> 說明如何從 Server 的 OpenAPI 定義重新產生本目錄的規格檔。
>
> **文件狀態：已核准。** 記錄目前的操作方式。

## 重新產生規格

1. 依 [API Contract] 更新 Server 的 API 實作，並在 [OpenAPI 產生器]新增或更新對應的端點定義。
2. 在 repository 根目錄執行以下指令：

   ```bash
   npm run openapi:generate
   ```

3. 查看 [openapi.yaml] 的輸出。每次執行都會重寫該檔案，規格異動請從 Server 的定義更新。

指令只會輸出已登錄的端點，目前包含 `GET /health` 與維護模組的 7 支 API。單獨修改 Markdown API Contract 不會更新輸出。

## Swagger UI

[openapi.yaml] 可供 Swagger UI 讀取。目前專案尚未掛載 Swagger UI，執行產生指令後會得到規格檔。若要在瀏覽器互動查看或試打 API，需另外設定 Swagger UI 讀取這份檔案。

[API Contract]: ../docs/api-contracts/README.md
[OpenAPI 產生器]: ../apps/server/src/scripts/generate-openapi.ts
[openapi.yaml]: ./openapi.yaml
