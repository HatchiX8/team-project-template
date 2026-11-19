import type { BlockSummary } from "@/app/page-template/_block/block-template/api/types";

/** 只供 Block 結構示範，不呼叫 Server 或讀取真實帳號。 */
export function getBlockSummary(): Promise<BlockSummary> {
  return Promise.resolve({ itemCount: 2 });
}
