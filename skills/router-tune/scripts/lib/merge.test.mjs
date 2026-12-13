import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { deepMergeObjects, readPresetSources } from "./merge.mjs";

test("recurses objects and replaces arrays", () => {
  const out = deepMergeObjects({ a: { x: 1, y: 2 }, list: [1] }, { a: { y: 3 }, list: [2] });
  assert.deepEqual(out, { a: { x: 1, y: 3 }, list: [2] });
});

test("null deletes an inherited key", () => {
  assert.deepEqual(deepMergeObjects({ a: 1, b: 2 }, { a: null }), { b: 2 });
});

test("does not mutate either input", () => {
  const lower = { a: { x: 1 } };
  deepMergeObjects(lower, { a: { y: 2 } });
  assert.deepEqual(lower, { a: { x: 1 } });
});

test("readPresetSources merges the project presets over the global ones", () => {
  const dir = mkdtempSync(join(tmpdir(), "rt-merge-"));
  const globalFile = join(dir, "g.jsonc");
  const projectFile = join(dir, "p.jsonc");
  writeFileSync(globalFile, `{
    // hand-tuned
    "activePreset": "base",
    "presets": { "base": { "medium": { "model": "opencode-go/old", "costRatio": 2 } } },
    "fallback": { "presets": { "base": { "opencode": ["base"] } } },
  }`);
  writeFileSync(projectFile, `{
    "presets": { "base": { "medium": { "model": "opencode-go/new" } } },
  }`);
  const out = readPresetSources(globalFile, projectFile);
  assert.equal(out.globalActivePreset, "base");
  assert.equal(out.presets.base.medium.model, "opencode-go/new");
  assert.equal(out.presets.base.medium.costRatio, 2);
  assert.deepEqual(out.fallbackPresets.base, { opencode: ["base"] });
});

test("readPresetSources tolerates missing files", () => {
  const out = readPresetSources("nope-a.jsonc", "nope-b.jsonc");
  assert.deepEqual(out.presets, {});
  assert.deepEqual(out.fallbackPresets, {});
});
