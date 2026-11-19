import type { z } from "zod";
import type { updateUser } from "@/modules/orgMaintenance/maintenance.schemas.js";
export type UserUpdate = z.output<typeof updateUser>;
