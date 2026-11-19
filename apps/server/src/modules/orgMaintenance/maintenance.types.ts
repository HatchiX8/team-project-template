import type { z } from "zod";
import type { updateUser } from "@/shared/org-maintenance-schemas.js";
export type UserUpdate = z.output<typeof updateUser>;
