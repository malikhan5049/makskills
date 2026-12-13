import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readGlobalState, assessHazard } from "./state.mjs";

test("reads activePreset and activeMode", () => {
  const home = mkdtempSync(join(tmpdir(), "rt-h-"));
  mkdirSync(join(home, ".config", "opencode"), { recursive: true });
  writeFileSync(join(home, ".config", "opencode", "opencode-model-router.state.json"),
    JSON.stringify({ activePreset: "mix-ui-q30", activeMode: "quality" }));
  const s = readGlobalState(home);
  assert.equal(s.activePreset, "mix-ui-q30");
  assert.equal(s.activeMode, "quality");
});

test("returns an empty shape when the state file is absent", () => {
  const home = mkdtempSync(join(tmpdir(), "rt-h2-"));
  assert.equal(readGlobalState(home).activePreset, undefined);
});

test("flags a repo-only preset leaking into another repo as a hazard", () => {
  const out = assessHazard({ activePreset: "mix-ui-q30", mergedPresetNames: ["myopencode-mix", "myopencode-go"] });
  assert.equal(out.level, "hazard");
  assert.match(out.message, /\/preset myopencode-mix/);
});

test("is ok when the active preset resolves here", () => {
  assert.equal(assessHazard({ activePreset: "mix-ui-q30", mergedPresetNames: ["mix-ui-q30"] }).level, "ok");
});

test("warns when a mode fights the preset", () => {
  const out = assessHazard({ activePreset: "myopencode-mix", activeMode: "quality", mergedPresetNames: ["myopencode-mix"] });
  assert.equal(out.level, "warn");
});

test("tolerates a corrupt state file", () => {
  const home = mkdtempSync(join(tmpdir(), "rt-h3-"));
  mkdirSync(join(home, ".config", "opencode"), { recursive: true });
  writeFileSync(join(home, ".config", "opencode", "opencode-model-router.state.json"), "{ nope");
  assert.equal(readGlobalState(home).activePreset, undefined);
});

test("reports unknown, not ok, when the state file cannot be parsed", () => {
  const home = mkdtempSync(join(tmpdir(), "rt-h4-"));
  mkdirSync(join(home, ".config", "opencode"), { recursive: true });
  writeFileSync(join(home, ".config", "opencode", "opencode-model-router.state.json"), "{ nope");
  const s = readGlobalState(home);
  const out = assessHazard({ activePreset: s.activePreset, activeMode: s.activeMode, mergedPresetNames: [], unreadable: s.error });
  assert.equal(out.level, "unknown");
});
