import { writeFile } from "node:fs/promises";
import { maintenanceOpenApi } from "@/modules/orgMaintenance/maintenance.openapi.js";
import { healthOpenApi } from "@/shared/health.openapi.js";
import { mergeOpenApiPaths } from "@/shared/openapi.js";

// 只登錄要發布的描述；module-template 範例不自動加入。
const modules = [healthOpenApi, maintenanceOpenApi];
const document = {
  openapi: "3.1.0",
  info: { title: "replace-me-team-project API", version: "0.0.0" },
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
    },
  },
  paths: mergeOpenApiPaths(modules),
};

// JSON syntax is valid YAML 1.2; keep a single generated artifact.
await writeFile(
  new URL("../../../../openapi/openapi.yaml", import.meta.url),
  JSON.stringify(document, null, 2) + "\n",
  "utf8",
);
