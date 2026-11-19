import * as repository from "@/modules/module-template/template.repository.js";
import { ApplicationError } from "@/shared/application-error.js";
import type {
  CreateTemplateBody,
  TemplateItem,
  UpdateTemplateBody,
} from "@/modules/module-template/template.types.js";

export async function listItems(): Promise<TemplateItem[]> {
  return repository.findAll();
}

export async function getItem(id: string): Promise<TemplateItem> {
  const result = await repository.findById(id);
  if (!result) throw new ApplicationError("not-found", "找不到資料");
  return result;
}

export async function createItem(
  body: CreateTemplateBody,
): Promise<TemplateItem> {
  return repository.create({
    title: body.title.trim(),
    description: body.description?.trim() ?? "",
  });
}

export async function updateItem(
  id: string,
  body: UpdateTemplateBody,
): Promise<TemplateItem> {
  const result = await repository.update(id, {
    title: body.title?.trim(),
    description: body.description?.trim(),
  });
  if (!result) throw new ApplicationError("not-found", "找不到資料");
  return result;
}

export async function deleteItem(id: string): Promise<void> {
  const result = await repository.remove(id);
  if (!result) throw new ApplicationError("not-found", "找不到資料");
}
