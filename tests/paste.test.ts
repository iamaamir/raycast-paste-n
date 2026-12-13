import assert from "node:assert/strict";
import { test } from "node:test";
import { pasteOrderOptions } from "../src/ui/order-options.ts";
import {
  composeText,
  countsFor,
  pasteLast,
  resolvePasteOrder,
  type ClipboardPort,
} from "../src/core/paste.ts";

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
  assert.equal(composeText(items, "newest-first"), "  newest  \n重复\ntext\n\n重复\ntext");
  assert.deepEqual(items, ["  newest  ", "重复\ntext", "", "重复\ntext"]);
});

for (const count of countsFor(6)) {
  test(`pastes exactly ${count} items in visible history order in one operation`, async () => {
    const items = ["6", "5", "4", "3", "2", "1"];
    const { clipboard, reads, pastes } = fixture(items);
    assert.deepEqual(await pasteLast(count, 6, clipboard, "newest-first"), { ok: true });
    assert.deepEqual(reads, Array.from({ length: count }, (_, offset) => offset));
    assert.deepEqual(pastes, [items.slice(0, count).join("\n")]);
  });
}

test("the first visible entry is pasted before the second", async () => {
  const { clipboard, pastes } = fixture(["top entry", "second entry\nwith a line break"]);
  assert.deepEqual(await pasteLast(2, 6, clipboard, "newest-first"), { ok: true });
  assert.deepEqual(pastes, ["top entry\nsecond entry\nwith a line break"]);
});

test("order preference defaults to oldest first and preserves explicit choices", () => {
  assert.equal(resolvePasteOrder("newest-first"), "newest-first");
  assert.equal(resolvePasteOrder("oldest-first"), "oldest-first");
  for (const value of [undefined, null, "", "invalid"]) {
    assert.equal(resolvePasteOrder(value), "oldest-first");
  }
});

test("the configured default is first and is the only option marked Default", () => {
  assert.deepEqual(pasteOrderOptions("newest-first"), [
    { value: "newest-first", title: "Newest First (Default)" },
    { value: "oldest-first", title: "Oldest First" },
  ]);
  assert.deepEqual(pasteOrderOptions("oldest-first"), [
    { value: "oldest-first", title: "Oldest First (Default)" },
    { value: "newest-first", title: "Newest First" },
  ]);
});

test("oldest first preserves text and does not mutate the input", () => {
  const items = ["  newest  ", "重复\ntext", "", "重复\ntext"];
  assert.equal(composeText(items, "oldest-first"), "重复\ntext\n\n重复\ntext\n  newest  ");
  assert.deepEqual(items, ["  newest  ", "重复\ntext", "", "重复\ntext"]);
});

const oldestFirstExamples = [
  "5\n6",
  "4\n5\n6",
  "3\n4\n5\n6",
  "2\n3\n4\n5\n6",
  "1\n2\n3\n4\n5\n6",
];

for (const count of countsFor(6)) {
  test(`pastes the selected ${count} items oldest first in one operation`, async () => {
    const { clipboard, reads, pastes } = fixture(["6", "5", "4", "3", "2", "1"]);
    assert.deepEqual(await pasteLast(count, 6, clipboard, "oldest-first"), { ok: true });
    assert.deepEqual(reads, Array.from({ length: count }, (_, offset) => offset));
    assert.deepEqual(pastes, [oldestFirstExamples[count - 2]]);
  });
}

test("invalid limits and counts cause no clipboard operations", async () => {
  const { clipboard, reads, pastes } = fixture([]);
  for (const limit of [0, 1, -1, 2.5, NaN, Infinity]) {
    assert.deepEqual(countsFor(limit), []);
    assert.deepEqual(await pasteLast(2, limit, clipboard, "newest-first"), {
      ok: false,
      reason: "invalid-count",
    });
  }
  assert.deepEqual(reads, []);
  assert.deepEqual(pastes, []);
});

test("invalid counts cause no clipboard operations", async () => {
  const { clipboard, reads, pastes } = fixture([]);
  for (const count of [0, 1, 7, -1, 2.5, NaN, Infinity]) {
    assert.deepEqual(await pasteLast(count, 6, clipboard, "newest-first"), {
      ok: false,
      reason: "invalid-count",
    });
  }
  assert.deepEqual(reads, []);
  assert.deepEqual(pastes, []);
});

test("a missing or non-text entry prevents partial paste", async () => {
  const { clipboard, pastes } = fixture(["newest", undefined, "oldest"]);
  assert.deepEqual(await pasteLast(3, 6, clipboard, "newest-first"), { ok: false, reason: "unavailable" });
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
  assert.deepEqual(await pasteLast(2, 6, failing, "newest-first"), { ok: false, reason: "read-failed" });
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
  assert.deepEqual(await pasteLast(2, 6, failing, "newest-first"), { ok: false, reason: "paste-failed" });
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
  const pending = pasteLast(2, 6, clipboard, "newest-first");
  assert.deepEqual(pastes, []);
  resolveOldest("oldest");
  assert.deepEqual(await pending, { ok: true });
  assert.deepEqual(pastes, ["newest\noldest"]);
});

test("a rejected read does not release the operation while another read is pending", async () => {
  let finish: (value: string) => void = () => assert.fail("reader not started");
  const delayed = new Promise<string>((resolve) => {
    finish = resolve;
  });
  const { clipboard, pastes } = fixture([]);
  const failing: ClipboardPort = {
    ...clipboard,
    readText: (offset) => (offset === 0 ? Promise.reject(new Error("private")) : delayed),
  };
  const pending = pasteLast(2, 6, failing, "newest-first");
  let settled = false;
  void pending.then(() => {
    settled = true;
  });

  await new Promise<void>((resolve) => setImmediate(resolve));
  assert.equal(settled, false);
  assert.deepEqual(pastes, []);
  finish("oldest");
  assert.deepEqual(await pending, { ok: false, reason: "read-failed" });
  assert.deepEqual(pastes, []);
});

test("a synchronous read throw is contained and every selected read is attempted", async () => {
  const { clipboard, pastes } = fixture([]);
  const offsets: number[] = [];
  const failing: ClipboardPort = {
    ...clipboard,
    readText(offset) {
      offsets.push(offset);
      if (offset === 0) throw new Error("private");
      return Promise.resolve("oldest");
    },
  };
  assert.deepEqual(await pasteLast(2, 6, failing, "oldest-first"), {
    ok: false,
    reason: "read-failed",
  });
  assert.deepEqual(offsets, [0, 1]);
  assert.deepEqual(pastes, []);
});
