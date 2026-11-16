import { randomInt } from "node:crypto";

// 大小寫英文字母與數字，排除容易看錯的 0、O、o、1、I、l，共 56 種。
const BINDING_KEY_CHARACTERS =
  "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
const BINDING_KEY_LENGTH = 16;

/** 種子資料與建立公司共用；格式見 bindingCredentials 資料規則。寫入違反 UNIQUE 時由呼叫端重新產生。 */
export function generateBindingKey(): string {
  return Array.from(
    { length: BINDING_KEY_LENGTH },
    () => BINDING_KEY_CHARACTERS[randomInt(BINDING_KEY_CHARACTERS.length)],
  ).join("");
}
