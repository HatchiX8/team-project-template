import { z } from "zod";

const text = (limit: number) =>
  z
    .string()
    .trim()
    .refine((value) => value.length > 0 && Array.from(value).length <= limit);
const companyNames = { name: text(100), displayName: text(20) };
export const status = z.enum(["active", "disabled"]);
export const staffRoles = ["handler", "manager", "analyst", "admin"] as const;
export const role = z.enum(["user", ...staffRoles]);
export const absent = z.undefined();
export const empty = z.strictObject({});
export const id = z.uuid();
const pageNumber = z.string().regex(/^[0-9]+$/);
export const listCompanies = z.strictObject({
  keyword: z.string().trim().optional(),
  page: pageNumber.optional(),
  pageSize: pageNumber.optional(),
});
export const listUsers = listCompanies.extend({
  type: z.enum(["customer", "staff"]),
});
export const createCompany = z.strictObject({
  ...companyNames,
  code: z
    .string()
    .trim()
    .transform((value) => value.replace(/[a-z]/g, (char) => char.toUpperCase()))
    .pipe(z.string().regex(/^[A-Z0-9]{2,10}$/)),
});
export const updateCompany = z
  .strictObject(companyNames)
  .partial()
  .refine((value) => Object.keys(value).length > 0);
export const updateCompanyStatus = z.strictObject({ status });
export const updateUser = z
  .strictObject({
    name: text(100),
    roleId: role,
    status,
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0);
