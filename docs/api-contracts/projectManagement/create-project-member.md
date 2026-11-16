# 新增專案成員

> 定義 `POST /api/projects/:projectId/members` 的請求、回應與限制，供前後端串接及驗收使用。
>
> **文件狀態：已核准。** 2026-11-06 使用者明確核准 r1 工作包 SHA-256 對應的本輪 DEC-001～011 修訂；既列未決事項維持未決，未驗證實作或測試。

## 適用範圍與 Endpoint

`POST /api/projects/:projectId/members`。admin／manager；admin 可操作全系統，manager 僅可操作自己負責的專案。

認證、格式與共用拒絕一併適用 [共通規則]；本檔與共通文件合併閱讀，不代表 API 已實作。

## Request 與驗證

| 位置 | 欄位 | 型別 | 必填 | 驗證 |
| --- | --- | --- | --- | --- |
| path | projectId | string | 必填 | 合法 UUID，不 trim |
| body | userId | string | 必填 | 合法 UUID，不 trim；須指向有效 handler／admin |
| body | type | string | 必填 | 僅 dispatcher／handler／backup |

不接受 query；body 必須是 JSON 物件，拒絕未知欄位。

必填 `userId, type`；專案須 active、使用者符合成員資格且未加入。

## 行為約定

僅 active 且已綁公司的 handler／admin 可加入；不要求與專案公司相同。同人同案僅一列、一種類型，三類人數不限、可不指派。停用專案先回 PROJECT_DISABLED，再處理資格與重複限制。解除後再加入須產生新 memberId。新增不回傳成員物件；重查成員清單時，未結單號仍依實際承接資料計算，不因剛新增就假定永遠為空。

## Response

HTTP 201；`success` 必有且為 true，`data` 必有且為 null。成功後重查成員清單；重查失敗只重試讀取，不自動重送新增。

## 請求與成功回應範例

範例互相獨立；ID 與資料為示意。實際請求帶 `Authorization: Bearer <accessToken>`。

```http
POST /api/projects/33333333-3333-4333-8333-333333333333/members
Content-Type: application/json

{"userId":"44444444-4444-4444-8444-444444444444","type":"handler"}
```

HTTP 201：

```json
{"success":true,"data":null}
```

## Error Code

除下列情境外，一併適用 [共通規則] 的格式、認證、越權、限流與系統錯誤；預設訊息集中於共通文件。

| HTTP | code | 條件 |
| --- | --- | --- |
| 404 | `PROJECT_NOT_FOUND` | 專案不存在或 manager 存取他案 |
| 404 | `USER_NOT_FOUND` | 指定人員不存在 |
| 400 | `PROJECT_DISABLED` | 專案 disabled，禁止新增設備／成員 |
| 400 | `PROJECT_MEMBER_NOT_ELIGIBLE` | 指定人員不符合成員資格 |
| 400 | `PROJECT_MEMBER_ALREADY_EXISTS` | 該人員已是專案成員 |

失敗回應示例（HTTP 404）：

```json
{
  "success": false,
  "error": {
    "code": "PROJECT_NOT_FOUND",
    "message": "找不到專案"
  }
}
```

## 關聯文件

- [入口]：端點索引與文件閱讀順序。
- [共通規則]：認證、回應型別、錯誤訊息與並行限制。

[入口]: ./README.md
[共通規則]: ./common.md
