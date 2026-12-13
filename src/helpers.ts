import {
  ITEM_SEPARATOR,
  MIN_PASTE_COUNT,
  ORDER_TITLES,
  PASTE_ORDER,
  type PasteOrder,
} from "./constants.ts";
import type { PreparedPaste } from "./types.ts";

function validLimit(limit: number): boolean {
  return Number.isSafeInteger(limit) && limit >= MIN_PASTE_COUNT;
}

export function isSupportedCount(count: number, max: number): boolean {
  return validLimit(max) && validLimit(count) && count <= max;
}

export function countsFor(max: number): number[] {
  return validLimit(max)
    ? Array.from({ length: max - MIN_PASTE_COUNT + 1 }, (_, index) => index + MIN_PASTE_COUNT)
    : [];
}

export function parsePasteOrder(value: unknown): PasteOrder | undefined {
  return value === PASTE_ORDER.NEWEST_FIRST || value === PASTE_ORDER.OLDEST_FIRST
    ? value
    : undefined;
}

export function pasteOrderOptions(defaultOrder: PasteOrder): {
  value: PasteOrder;
  title: string;
}[] {
  const otherOrders = Object.values(PASTE_ORDER).filter((order) => order !== defaultOrder);

  return [defaultOrder, ...otherOrders].map((value) => ({
    value,
    title: value === defaultOrder ? `${ORDER_TITLES[value]} (Default)` : ORDER_TITLES[value],
  }));
}

export function composeText(newestFirst: readonly string[], order: PasteOrder): string {
  const items = order === PASTE_ORDER.OLDEST_FIRST ? [...newestFirst].reverse() : newestFirst;
  return items.join(ITEM_SEPARATOR);
}

export function preparePaste(
  reads: readonly PromiseSettledResult<string | undefined>[],
  order: PasteOrder,
): PreparedPaste {
  if (
    !reads.every(
      (read): read is PromiseFulfilledResult<string | undefined> => read.status === "fulfilled",
    )
  ) {
    return { ok: false, reason: "read-failed" };
  }

  const items = reads.map((read) => read.value);
  if (!items.every((item): item is string => typeof item === "string")) {
    return { ok: false, reason: "unavailable" };
  }

  return { ok: true, text: composeText(items, order) };
}
