/*
 * 種子資料：五筆角色與內部公司。由 `prisma db seed` 執行，不隨 Migration 自動執行。
 * 可重複執行：資料已存在就跳過，不覆蓋。binding_key 不寫入版控，也不輸出到終端機。
 */
import { Prisma } from "@prisma/client";

import { loadEnvironment } from "@/config/environment.js";
import { INTERNAL_COMPANY_ID } from "@/config/internal-company.js";
import { SYSTEM_ACTOR_ID } from "@/config/system-actor.js";
import {
  disconnectDatabase,
  getPrismaClient,
} from "@/infrastructure/database/client.js";
import { generateBindingKey } from "@/shared/binding-key.js";

const ROLES = [
  { id: "user", name: "使用者" },
  { id: "handler", name: "處理人員" },
  { id: "manager", name: "負責人" },
  { id: "analyst", name: "分析者" },
  { id: "admin", name: "系統管理人" },
];
const BINDING_KEY_MAX_ATTEMPTS = 5;

async function seedRoles(): Promise<void> {
  await getPrismaClient().role.createMany({
    data: ROLES.map((role) => ({ ...role, createId: SYSTEM_ACTOR_ID })),
    skipDuplicates: true,
  });
}

async function seedInternalCompany(): Promise<void> {
  const db = getPrismaClient();
  const existing = await db.company.findUnique({
    where: { id: INTERNAL_COMPANY_ID },
    select: { id: true },
  });
  if (existing) return;

  for (let attempt = 1; ; attempt += 1) {
    try {
      await db.company.create({
        data: {
          id: INTERNAL_COMPANY_ID,
          name: "怡良電機",
          displayName: "怡良",
          code: "YILIANG",
          bindingKey: generateBindingKey(),
          status: "active",
          createId: SYSTEM_ACTOR_ID,
        },
      });
      return;
    } catch (error) {
      // 違反 UNIQUE 時重新產生金鑰；連續失敗代表是名稱或代碼衝突，交由工程師處理。
      const isDuplicate =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002";
      if (!isDuplicate || attempt >= BINDING_KEY_MAX_ATTEMPTS) throw error;
    }
  }
}

async function assertInternalCompanyReady(): Promise<void> {
  const company = await getPrismaClient().company.findUnique({
    where: { id: INTERNAL_COMPANY_ID },
    select: { status: true, bindingKey: true },
  });
  if (!company) throw new Error("內部公司不存在");
  if (company.status !== "active") throw new Error("內部公司不是 active");
  if (!company.bindingKey) throw new Error("內部公司的 binding_key 是空值");
}

loadEnvironment();
let failed = false;
try {
  await seedRoles();
  await seedInternalCompany();
  await assertInternalCompanyReady();
  console.log("種子資料已就緒");
} catch (error) {
  failed = true;
  console.error(
    "種子資料執行失敗：",
    error instanceof Error ? error.message : "未知錯誤",
  );
} finally {
  await disconnectDatabase();
}
process.exit(failed ? 1 : 0);
