import { z } from "zod";
export const status = z.enum(["active", "disabled"]);
export const role = z.enum(["user", "admin"]);
export const absent = z.undefined();
export const empty = z.strictObject({});
export const id = z.uuid();
const pageNumber = z.string().regex(/^[0-9]+$/);
export const listUsers = z.strictObject({
  keyword: z.string().trim().optional(),
  page: pageNumber.optional(),
  pageSize: pageNumber.optional(),
});
export const updateUser = z
  .strictObject({
    name: z
      .string()
      .trim()
      .refine((value) => value.length > 0 && Array.from(value).length <= 100),
    roleId: role,
    status,
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0);
