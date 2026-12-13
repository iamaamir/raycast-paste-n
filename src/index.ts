import { MAX_HISTORY_ITEMS, type PasteOrder } from "./constants.ts";
import { countsFor, isSupportedCount, preparePaste } from "./helpers.ts";
import type { ClipboardPort, PasteResult } from "./types.ts";

export function createPaste(clipboard: ClipboardPort, max = MAX_HISTORY_ITEMS) {
  async function pasteLast(count: number, order: PasteOrder): Promise<PasteResult> {
    if (!isSupportedCount(count, max)) {
      return { ok: false, reason: "invalid-count" };
    }

    // Wait for every read, including synchronous adapter failures, before releasing the operation.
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

  return { counts: countsFor(max), pasteLast };
}
