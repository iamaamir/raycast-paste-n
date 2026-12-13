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
    assert.throws(() => parsePasteOrder(value), /Invalid paste order preference/);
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
  const options = pasteOrderOptions(defaultOrder);
  assert.deepEqual(
    preference.data.map((entry: { value: string }) => entry.value).sort(),
    ["newest-first", "oldest-first"],
  );
  assert.equal(options[0].value, defaultOrder);
  assert.ok(options[0].title.endsWith(" (Default)"));
});
