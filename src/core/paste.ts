export type ClipboardPort = Readonly<{
  readText: (offset: number) => Promise<string | undefined>;
  pasteText: (text: string) => Promise<void>;
}>;

export type PasteOrder = "newest-first" | "oldest-first";

export function parsePasteOrder(value: unknown): PasteOrder | undefined {
  return value === "newest-first" || value === "oldest-first" ? value : undefined;
}

type ReadFailure = Readonly<{ ok: false; reason: "unavailable" | "read-failed" }>;

export type PasteResult =
  | Readonly<{ ok: true }>
  | ReadFailure
  | Readonly<{ ok: false; reason: "invalid-count" | "paste-failed" }>;

type PreparedPaste = Readonly<{ ok: true; text: string }> | ReadFailure;

const MIN_PASTE_COUNT = 2;

function validLimit(max: number): boolean {
  return Number.isSafeInteger(max) && max >= MIN_PASTE_COUNT;
}

export function countsFor(max: number): number[] {
  return validLimit(max)
    ? Array.from({ length: max - MIN_PASTE_COUNT + 1 }, (_, index) => index + MIN_PASTE_COUNT)
    : [];
}

export function composeText(newestFirst: readonly string[], order: PasteOrder): string {
  const items = order === "oldest-first" ? [...newestFirst].reverse() : newestFirst;
  return items.join("\n");
}

// Only a complete set of successful text reads can produce a paste payload.
function preparePaste(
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

export async function pasteLast(
  count: number,
  max: number,
  clipboard: ClipboardPort,
  order: PasteOrder,
): Promise<PasteResult> {
  if (!validLimit(max) || !Number.isSafeInteger(count) || count < MIN_PASTE_COUNT || count > max) {
    return { ok: false, reason: "invalid-count" };
  }

  // Await every read, even when one fails, before releasing the caller's operation.
  // The async callback also converts a synchronous adapter throw into a rejection.
  const reads = await Promise.allSettled(
    Array.from({ length: count }, async (_, offset) => clipboard.readText(offset)),
  );
  const prepared = preparePaste(reads, order);
  if (!prepared.ok) return prepared;

  try {
    await clipboard.pasteText(prepared.text);
    return { ok: true };
  } catch {
    return { ok: false, reason: "paste-failed" };
  }
}
