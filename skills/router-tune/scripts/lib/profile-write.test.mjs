import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { snapshot, atomicWrite, validateCandidate } from "./profile-file.mjs";

const tmp = () => mkdtempSync(join(tmpdir(), "rt-w-"));

test("snapshot keeps the original and writes into versionsDir", () => {
  const dir = tmp();
  const file = join(dir, "overrides.jsonc");
  writeFileSync(file, "{}\n");
  const versions = join(dir, "versions");
  mkdirSync(versions, { recursive: true });
  const out = snapshot(file, versions, "20261213-101500", "mix-ui-q30");
  assert.ok(out && existsSync(out));
  assert.equal(readFileSync(out, "utf8"), "{}\n");
});

test("snapshot returns null for a file that does not exist yet", () => {
  const dir = tmp();
  assert.equal(snapshot(join(dir, "missing.jsonc"), join(dir, "v"), "t", "l"), null);
});

test("atomicWrite replaces content and leaves no temp file", () => {
  const dir = tmp();
  const file = join(dir, "a.jsonc");
  writeFileSync(file, "old");
  atomicWrite(file, "new");
  assert.equal(readFileSync(file, "utf8"), "new");
  assert.equal(readdirSync(dir).some((n) => n.endsWith(".tmp")), false);
});

test("atomicWrite retries a locked file instead of throwing immediately", () => {
  const dir = tmp();
  const file = join(dir, "b.jsonc");
  writeFileSync(file, "old");
  let calls = 0;
  assert.doesNotThrow(() => atomicWrite(file, "new", {
    retries: 3,
    delayMs: 1,
    _rename: () => {
      calls += 1;
      if (calls < 3) {
        const error = new Error("locked");
        error.code = "EPERM";
        throw error;
      }
    },
  }));
  assert.equal(calls, 3);
});

const plan = {
  preset: "mix-ui-q30",
  tier: "medium",
  pct: 30,
  tierConfig: { model: "opencode-go/glm-5.3", costRatio: 2.6 },
  baseline: { blendUsd: 0.39, costRatio: 2 },
};
const catalog = { models: [{ provider: "opencode-go", id: "glm-5.3", configId: "opencode-go/glm-5.3", blendUsd: 1.46 }] };

const goodText = '{\r\n  "presets": {\r\n    "mix-ui-q30": { "fast": {"model":"a"}, "medium": {"model":"opencode-go/glm-5.3"}, "heavy": {"model":"c"} }\r\n  }\r\n}\r\n';

test("validateCandidate accepts a well-formed generated preset", () => {
  assert.deepEqual(validateCandidate({ text: goodText, plan, catalog, before: goodText }), []);
});

test("validateCandidate rejects an id that is not in the catalog", () => {
  const text = '{ "presets": { "mix-ui-q30": { "fast": {"model":"a"}, "medium": {"model":"opencode-go/nope"}, "heavy": {"model":"c"} } } }';
  const errors = validateCandidate({ text, plan, catalog, before: "" });
  assert.ok(errors.some((e) => /catalog/i.test(e)));
});

test("validateCandidate rejects a double provider prefix", () => {
  const bad = { ...plan, tierConfig: { model: "opencode/opencode/hy4-flash-free", costRatio: 1 } };
  const errors = validateCandidate({ text: "{}", plan: bad, catalog, before: "{}" });
  assert.ok(errors.some((e) => /double/i.test(e)));
});

test("validateCandidate rejects a ratio above the ceiling", () => {
  const hot = { ...plan, tierConfig: { model: "opencode-go/glm-5.3", costRatio: 9 } };
  const errors = validateCandidate({ text: goodText, plan: hot, catalog, before: goodText });
  assert.ok(errors.some((e) => /ceiling/i.test(e)));
});

test("validateCandidate rejects a preset missing a tier", () => {
  const text = '{ "presets": { "mix-ui-q30": { "fast": {"model":"a"}, "medium": {"model":"opencode-go/glm-5.3"} } } }';
  const errors = validateCandidate({ text, plan, catalog, before: "" });
  assert.ok(errors.some((e) => /tier/i.test(e)));
});

test("validateCandidate rejects changed bytes outside the regions", () => {
  const before = '{\r\n  "rules": ["keep me"]\r\n}\r\n';
  const after = '{\r\n  "rules": ["changed"]\r\n}\r\n';
  const errors = validateCandidate({ text: after, plan, catalog, before });
  assert.ok(errors.some((e) => /outside/i.test(e)));
});

test("validateCandidate reports unparseable text instead of throwing", () => {
  const errors = validateCandidate({ text: "{ nope ", plan, catalog, before: "" });
  assert.ok(errors.some((e) => /parse/i.test(e)));
});
