import { createElement } from "react";

export function TemplateList({
  items,
}: {
  items: readonly { id: string; label: string }[];
}) {
  return createElement(
    "ul",
    { className: "list-inside list-disc space-y-2" },
    items.map((item) => createElement("li", { key: item.id }, item.label)),
  );
}
