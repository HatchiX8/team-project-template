/** LINE Messaging API 推播；只負責送出，訊息內容與通知對象由各模組決定。 */

const LINE_REQUEST_TIMEOUT_MS = 5_000;
const LINE_BOT_URL = "https://api.line.me/v2/bot";

/** LINE 訊息物件（text、flex 等），結構依 LINE Messaging API 定義。 */
export type LineMessage = Readonly<Record<string, unknown>>;

/** 組出在 LINE 內開啟本系統頁面的 LIFF 連結；`path` 須以 `/` 開頭。 */
export function buildLiffUrl(path: string): string {
  return `https://liff.line.me/${process.env.LINE_LIFF_ID ?? ""}${path}`;
}

/**
 * 推送訊息給單一 LINE 使用者（`users.line_user_id`）。
 * LINE 回應非成功或逾時時拋出錯誤，由呼叫端決定是否影響主要流程。
 */
export async function pushLineMessage(
  lineUserId: string,
  messages: readonly LineMessage[],
): Promise<void> {
  const response = await fetch(`${LINE_BOT_URL}/message/push`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.LINE_CHANNEL_ACCESS_TOKEN ?? ""}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ to: lineUserId, messages }),
    signal: AbortSignal.timeout(LINE_REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`LINE 推播 API 回應 ${response.status}`);
  }
}

/** Remove a previously assigned rich menu when account maintenance requires it. */
export async function unlinkRichMenu(lineUserId: string): Promise<void> {
  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN?.trim();
  if (!token || process.env.NODE_ENV === "test") return;
  try {
    const response = await fetch(
      `${LINE_BOT_URL}/user/${encodeURIComponent(lineUserId)}/richmenu`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(LINE_REQUEST_TIMEOUT_MS),
      },
    );
    if (!response.ok) throw new Error(`LINE rich menu API returned ${response.status}`);
  } catch (error) {
    console.error("LINE rich menu unlink failed", error instanceof Error ? error.message : "");
  }
}
