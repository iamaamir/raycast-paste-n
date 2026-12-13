export type ClipboardPort = Readonly<{
  readText: (offset: number) => Promise<string | undefined>;
  pasteText: (text: string) => Promise<void>;
}>;

export type PasteOrder = "newest-first" | "oldest-first";

export function resolvePasteOrder(value: unknown): PasteOrder {
  return value === "oldest-first" ? "oldest-first" : "newest-first";
}

export type PasteResult =
  | { ok: true }
  | {
      ok: false;
      reason: "invalid-count" | "unavailable" | "read-failed" | "paste-failed";
    };

export function countsFor(max: number): number[] {
  return Array.from({ length: max - 1 }, (_, index) => index + 2);
}

export function composeText(
  newestFirst: readonly string[],
  order: PasteOrder = "newest-first",
): string {
  const items = order === "oldest-first" ? [...newestFirst].reverse() : newestFirst;
  return items.join("\n");
}

export async function pasteLast(
  count: number,
  max: number,
  clipboard: ClipboardPort,
  order: PasteOrder = "newest-first",
): Promise<PasteResult> {
  if (!Number.isInteger(count) || count < 2 || count > max) {
    return { ok: false, reason: "invalid-count" };
  }

  let items: (string | undefined)[];
  try {
    items = await Promise.all(
      Array.from({ length: count }, (_, offset) => clipboard.readText(offset)),
    );
  } catch {
    return { ok: false, reason: "read-failed" };
  }

  if (!items.every((item): item is string => typeof item === "string")) {
    return { ok: false, reason: "unavailable" };
  }

  try {
    await clipboard.pasteText(composeText(items, order));
    return { ok: true };
  } catch {
    return { ok: false, reason: "paste-failed" };
  }
}
