import { createElement } from "react";

export function BlockSummaryView({ label }: { label: string }) {
  return createElement("p", { className: "text-text-secondary" }, label);
}
