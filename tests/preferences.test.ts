import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { parsePasteOrder } from "../src/core/paste.ts";
import { pasteOrderOptions } from "../src/ui/order-options.ts";

test("valid preferences preserve the explicit choice", () => {
  assert.equal(parsePasteOrder("newest-first"), "newest-first");
  assert.equal(parsePasteOrder("oldest-first"), "oldest-first");
});

test("invalid preferences do not silently select an order", () => {
  for (const value of [undefined, null, "", "invalid"]) {
    assert.equal(parsePasteOrder(value), undefined);
  }
});

test("manifest default is a supported choice and appears first", () => {
  const manifest = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  const preference = manifest.preferences.find(
    (entry: { name: string }) => entry.name === "pasteOrder",
  );
  assert.ok(preference);
  assert.equal(preference.type, "dropdown");

  const defaultOrder = parsePasteOrder(preference.default);
  assert.ok(defaultOrder);
  const options = pasteOrderOptions(defaultOrder);
  assert.deepEqual(
    preference.data.map((entry: { value: string }) => entry.value).sort(),
    ["newest-first", "oldest-first"],
  );
  assert.equal(options[0].value, defaultOrder);
  assert.ok(options[0].title.endsWith(" (Default)"));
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

test("settings and command use the same order labels", () => {
  const manifest = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  const preference = manifest.preferences.find(
    (entry: { name: string }) => entry.name === "pasteOrder",
  );
  assert.ok(preference);
  for (const option of pasteOrderOptions("newest-first")) {
    const setting = preference.data.find((entry: { value: string }) => entry.value === option.value);
    assert.ok(setting);
    assert.equal(setting.title, option.title.replace(/ \(Default\)$/, ""));
  }
});
