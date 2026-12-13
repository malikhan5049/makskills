import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  detectEol, findRegion, ensureRegions, replaceRegion,
  renderPresetEntry, outsideText, assertOutsideIdentical,
} from "./profile-file.mjs";
import { parseJsonc } from "./jsonc.mjs";

const crlf = readFileSync(new URL("../../fixtures/overrides-crlf.jsonc", import.meta.url), "utf8")
  .replace(/\r?\n/g, "\r\n");
const body = (name) => renderPresetEntry(name, {
  fast: { model: "a" }, medium: { model: "b" }, heavy: { model: "c" },
});

test("detects CRLF", () => {
  assert.equal(detectEol(crlf), "\r\n");
});

test("creates both regions in an empty file and keeps it parseable", () => {
  const out = ensureRegions("{\r\n}\r\n");
  assert.ok(findRegion(out, "presets"));
  assert.ok(findRegion(out, "fallback"));
});

test("inserts regions into a file that has neither", () => {
  const out = ensureRegions(crlf);
  assert.ok(findRegion(out, "presets"));
  assert.ok(findRegion(out, "fallback"));
});

test("replacing the presets region adds the preset", () => {
  const out = replaceRegion(ensureRegions(crlf), "presets", body("mix-ui-q30"));
  assert.ok(out.includes('"mix-ui-q30"'));
  assert.ok(out.includes('"myopencode-mix"'));
});

test("hand-written text outside the regions is byte-identical", () => {
  const before = ensureRegions(crlf);
  const after = replaceRegion(before, "presets", body("mix-ui-q30"));
  assert.equal(outsideText(after), outsideText(before));
  assert.doesNotThrow(() => assertOutsideIdentical(before, after));
});

test("a // inside a description survives the splice", () => {
  const entry = renderPresetEntry("mix-x", {
    fast: { model: "a" }, medium: { model: "b" }, heavy: { model: "c" },
    description: "see https://opencode.ai",
  });
  const out = replaceRegion(ensureRegions(crlf), "presets", entry);
  assert.ok(out.includes("https://opencode.ai"));
});

test("refuses to splice when a marker appears twice", () => {
  const text = "// >>> router-tune:presets (managed) >>>\n// >>> router-tune:presets (managed) >>>\n// <<< router-tune:presets <<<";
  assert.throws(() => findRegion(text, "presets"), /duplicate/i);
});

test("adding a second preset keeps both and stays parseable", () => {
  const once = replaceRegion(ensureRegions(crlf), "presets", body("mix-a-q10"));
  const twice = replaceRegion(once, "presets", body("mix-a-q10") + body("mix-b-q20"));
  assert.ok(twice.includes('"mix-a-q10"'));
  assert.ok(twice.includes('"mix-b-q20"'));
});

test("regions inserted into an empty presets object keep it parseable", () => {
  const text = '{\r\n  "presets": {},\r\n  "fallback": { "presets": {} }\r\n}\r\n';
  const out = ensureRegions(text);
  assert.doesNotThrow(() => parseJsonc(out));
  assert.ok(findRegion(out, "presets"));
});

