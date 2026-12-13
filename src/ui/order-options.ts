import type { PasteOrder } from "../core/paste.ts";

export function pasteOrderOptions(defaultOrder: PasteOrder): {
  value: PasteOrder;
  title: string;
}[] {
  const otherOrder = defaultOrder === "newest-first" ? "oldest-first" : "newest-first";
  const titles: Record<PasteOrder, string> = {
    "newest-first": "Newest First",
    "oldest-first": "Oldest First",
  };

  return [
    { value: defaultOrder, title: `${titles[defaultOrder]} (Default)` },
    { value: otherOrder, title: titles[otherOrder] },
  ];
}
