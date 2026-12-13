import assert from "node:assert/strict";
import { test } from "node:test";
import { composeText, countsFor, pasteLast, type ClipboardPort } from "../src/core/paste.ts";

function fixture(items: readonly (string | undefined)[]) {
  const reads: number[] = [];
  const pastes: string[] = [];
  const clipboard: ClipboardPort = {
    async readText(offset) {
      reads.push(offset);
      return items[offset];
    },
    async pasteText(text) {
      pastes.push(text);
    },
  };
  return { clipboard, reads, pastes };
}

test("counts follow the configured API limit", () => {
  assert.deepEqual(countsFor(6), [2, 3, 4, 5, 6]);
  assert.deepEqual(countsFor(8), [2, 3, 4, 5, 6, 7, 8]);
});

test("compose preserves whitespace, multiline text, duplicates and Unicode", () => {
  const items = ["  newest  ", "重复\ntext", "", "重复\ntext"];
  assert.equal(composeText(items), "  newest  \n重复\ntext\n\n重复\ntext");
  assert.deepEqual(items, ["  newest  ", "重复\ntext", "", "重复\ntext"]);
});

for (const count of countsFor(6)) {
  test(`pastes exactly ${count} items in visible history order in one operation`, async () => {
    const items = ["6", "5", "4", "3", "2", "1"];
    const { clipboard, reads, pastes } = fixture(items);
    assert.deepEqual(await pasteLast(count, 6, clipboard), { ok: true });
    assert.deepEqual(reads, Array.from({ length: count }, (_, offset) => offset));
    assert.deepEqual(pastes, [items.slice(0, count).join("\n")]);
  });
}

test("the first visible entry is pasted before the second", async () => {
  const { clipboard, pastes } = fixture(["top entry", "second entry\nwith a line break"]);
  assert.deepEqual(await pasteLast(2, 6, clipboard), { ok: true });
  assert.deepEqual(pastes, ["top entry\nsecond entry\nwith a line break"]);
});

test("invalid counts cause no clipboard operations", async () => {
  const { clipboard, reads, pastes } = fixture([]);
  for (const count of [0, 1, 7, -1, 2.5, NaN, Infinity]) {
    assert.deepEqual(await pasteLast(count, 6, clipboard), {
      ok: false,
      reason: "invalid-count",
    });
  }
  assert.deepEqual(reads, []);
  assert.deepEqual(pastes, []);
});

test("a missing or non-text entry prevents partial paste", async () => {
  const { clipboard, pastes } = fixture(["newest", undefined, "oldest"]);
  assert.deepEqual(await pasteLast(3, 6, clipboard), { ok: false, reason: "unavailable" });
  assert.deepEqual(pastes, []);
});

test("a read failure prevents paste and does not expose clipboard data", async () => {
  const { clipboard, pastes } = fixture(["newest"]);
  const failing: ClipboardPort = {
    ...clipboard,
    async readText() {
      throw new Error("private data");
    },
  };
  assert.deepEqual(await pasteLast(2, 6, failing), { ok: false, reason: "read-failed" });
  assert.deepEqual(pastes, []);
});

test("a failed paste is reported without retry", async () => {
  const { clipboard, pastes } = fixture(["newest", "oldest"]);
  const failing: ClipboardPort = {
    ...clipboard,
    async pasteText(text) {
      pastes.push(text);
      throw new Error("private data");
    },
  };
  assert.deepEqual(await pasteLast(2, 6, failing), { ok: false, reason: "paste-failed" });
  assert.deepEqual(pastes, ["newest\noldest"]);
});

test("all reads must finish before paste, regardless of completion order", async () => {
  let resolveOldest: (text: string) => void = () => assert.fail("reader not started");
  const oldest = new Promise<string>((resolve) => {
    resolveOldest = resolve;
  });
  const pastes: string[] = [];
  const clipboard: ClipboardPort = {
    readText: (offset) => (offset === 0 ? Promise.resolve("newest") : oldest),
    async pasteText(text) {
      pastes.push(text);
    },
  };
  const pending = pasteLast(2, 6, clipboard);
  assert.deepEqual(pastes, []);
  resolveOldest("oldest");
  assert.deepEqual(await pending, { ok: true });
  assert.deepEqual(pastes, ["newest\noldest"]);
});
