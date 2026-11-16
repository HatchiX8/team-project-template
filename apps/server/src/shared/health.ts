import { z } from "zod";

export const healthPath = "/health";
export const healthResponseSchema = z.strictObject({ status: z.literal("ok") });
export const healthResponse = { status: "ok" } satisfies z.infer<typeof healthResponseSchema>;
