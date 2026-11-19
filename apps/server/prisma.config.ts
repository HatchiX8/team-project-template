import { defineConfig, env } from "prisma/config";

import {
  loadEnvironment,
  requireEnvironmentVariables,
} from "./src/config/environment.ts";

const { nodeEnv } = loadEnvironment();
const isDevelopment = nodeEnv === "development";
requireEnvironmentVariables(
  isDevelopment
    ? ["MIGRATION_DATABASE_URL", "SHADOW_DATABASE_URL"]
    : ["DATABASE_URL"],
);

// Prisma 7.10：連線 URL 放 config；多檔 schema 指向 prisma 目錄
export default defineConfig({
  schema: "prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: env(isDevelopment ? "MIGRATION_DATABASE_URL" : "DATABASE_URL"),
    ...(isDevelopment ? { shadowDatabaseUrl: env("SHADOW_DATABASE_URL") } : {}),
  },
});
