import type {
  CreateTemplateBody,
  TemplateItem,
  UpdateTemplateBody,
} from "@/modules/module-template/template.types.js";

/** 尚未接 DB，先用記憶體模擬 */
const items: TemplateItem[] = [];

export function findAll(): Promise<TemplateItem[]> {
  return Promise.resolve([...items]);
}

export function findById(id: string): Promise<TemplateItem | null> {
  return Promise.resolve(items.find((item) => item.id === id) ?? null);
}

export function create(data: CreateTemplateBody): Promise<TemplateItem> {
  const item: TemplateItem = {
    id: String(items.length + 1),
    title: data.title,
    description: data.description ?? "",
    createdAt: new Date().toISOString(),
  };
  items.push(item);
  return Promise.resolve(item);
}

export function update(
  id: string,
  data: UpdateTemplateBody,
): Promise<TemplateItem | null> {
  const index = items.findIndex((item) => item.id === id);
  if (index < 0) return Promise.resolve(null);

  items[index] = { ...items[index], ...data };
  return Promise.resolve(items[index]);
}

export function remove(id: string): Promise<boolean> {
  const index = items.findIndex((item) => item.id === id);
  if (index < 0) return Promise.resolve(false);

  items.splice(index, 1);
  return Promise.resolve(true);
}
