export type TemplateItem = {
  id: string;
  title: string;
  description: string;
  createdAt: string;
};

export type CreateTemplateBody = {
  title: string;
  description?: string;
};

export type UpdateTemplateBody = {
  title?: string;
  description?: string;
};

export function isCreateTemplateBody(
  value: unknown,
): value is CreateTemplateBody {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    "title" in value &&
    typeof value.title === "string" &&
    (!("description" in value) ||
      value.description === undefined ||
      typeof value.description === "string")
  );
}

export function isUpdateTemplateBody(
  value: unknown,
): value is UpdateTemplateBody {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    (!("title" in value) ||
      value.title === undefined ||
      typeof value.title === "string") &&
    (!("description" in value) ||
      value.description === undefined ||
      typeof value.description === "string")
  );
}
