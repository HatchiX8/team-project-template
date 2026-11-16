import { z } from "zod";

export const projectId = z.uuid();
export const noBody = z.undefined();
export const noQuery = z.strictObject({});
export const listProjects = z.strictObject({
  keyword: z.string().trim().optional(),
  companyId: projectId.optional(),
  page: z.string().optional(),
  pageSize: z.string().optional(),
});
export const assignableUsers = z.strictObject({
  type: z.enum(["member", "manager"]),
});

const text = (max: number) =>
  z
    .string()
    .trim()
    .refine(
      (value) =>
        Array.from(value).length > 0 && Array.from(value).length <= max,
    );
const details = {
  name: text(100),
  startDate: z.iso.date(),
  endDate: z.iso.date().nullable().optional(),
  description: z
    .string()
    .trim()
    .transform((value) => value || null)
    .refine(
      (value) => value === null || Buffer.byteLength(value, "utf8") <= 65_535,
    )
    .nullable()
    .optional(),
};
const nonempty = (value: object) => Object.keys(value).length > 0;
export const createProject = z.strictObject({
  ...details,
  companyId: projectId,
  managerUserId: projectId,
});
export const updateProject = z.strictObject(details).partial().refine(nonempty);
export const changeCompany = z.strictObject({ companyId: projectId });
export const changeManager = z.strictObject({ managerUserId: projectId });
export const projectStatus = z.enum(["active", "disabled"]);
export const updateStatus = z.strictObject({ status: projectStatus });
export const memberType = z.enum(["dispatcher", "handler", "backup"]);
export const createMember = z.strictObject({
  userId: projectId,
  type: memberType,
});
export const changeMember = z.strictObject({ type: memberType });
export const equipmentType = z.enum(["hardware", "software"]);
export const createEquipment = z.strictObject({
  name: text(100),
  code: text(50).transform((value) =>
    value.replace(/[a-z]/g, (letter) => letter.toUpperCase()),
  ),
  type: equipmentType,
});
export const editEquipment = createEquipment.partial().refine(nonempty);
export const rowId = z
  .string()
  .regex(/^[0-9]+$/)
  .transform(Number)
  .refine((id) => Number.isSafeInteger(id) && id > 0 && id <= 2_147_483_647);
