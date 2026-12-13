import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { dispatch } from "./profile.mjs";
import { normalizeItems } from "./lib/catalog.mjs";

const payload = JSON.parse(readFileSync(new URL("../fixtures/catalog-sample.json", import.meta.url)));
const catalog = { models: normalizeItems("opencode-go", payload), fetchedAt: "2026-12-13T10:00:00.000Z", sha256: "fixture" };
const rows = [
  { id: "deepseek-v4.1-flash", rank: 50, focusWeights: {} },
  { id: "glm-5.3", rank: 80, focusWeights: {} },
];
const presets = {
  "myopencode-mix": {
    fast: { model: "opencode/hy4-flash-free", costRatio: 1, steps: 30 },
    medium: { model: "opencode-go/deepseek-v4.1-flash", costRatio: 2, steps: 60 },
    heavy: { model: "opencode-go/glm-5.3", costRatio: 8, steps: 120 },
  },
};
const fixtureDeps = { cwd: process.cwd(), dryRun: true, catalogOverride: catalog, rowsOverride: rows, presetsOverride: presets };

test("plan without a request exits 2 with usage", async () => {
  const out = await dispatch(["plan"], fixtureDeps);
  assert.equal(out.code, 2);
  assert.match(out.stderr, /usage/i);
});

test("plan --json emits a plan object with a hash", async () => {
  const out = await dispatch(["plan", "ui worth it", "--tier", "medium", "--pct", "300", "--json"], fixtureDeps);
  assert.equal(out.code, 0);
  const plan = JSON.parse(out.stdout);
  assert.equal(typeof plan.preset, "string");
  assert.equal(plan.hash.length, 12);
});

test("plan reports rungs instead of a placebo when the budget buys nothing", async () => {
  const out = await dispatch(["plan", "ui worth it", "--tier", "medium", "--pct", "30", "--json"], fixtureDeps);
  assert.equal(out.code, 0);
  const plan = JSON.parse(out.stdout);
  assert.equal(plan.blocked, "no-upgrade-in-budget");
  assert.equal(plan.rungs.length, 1);
});

test("apply without --from-plan refuses", async () => {
  const out = await dispatch(["apply"], fixtureDeps);
  assert.equal(out.code, 2);
  assert.match(out.stderr, /from-plan/i);
});

test("apply with a mismatched hash refuses", async () => {
  const out = await dispatch(["apply", "--from-plan", "deadbeef1234"], fixtureDeps);
  assert.notEqual(out.code, 0);
  assert.match(out.stderr, /stale|mismatch|pending/i);
});

test("status reports the hazard for a foreign active preset", async () => {
  const out = await dispatch(["status", "--json"], {
    ...fixtureDeps,
    stateOverride: { activePreset: "mix-elsewhere-q10" },
  });
  assert.match(out.stdout, /hazard/i);
});

test("unknown subcommand exits 2", async () => {
  const out = await dispatch(["frobnicate"], fixtureDeps);
  assert.equal(out.code, 2);
});

test("parses the percentage from the request when --pct is absent", async () => {
  const out = await dispatch(["plan", "ui worth +30%", "--tier", "medium", "--json"], fixtureDeps);
  assert.equal(out.code, 0);
  assert.equal(JSON.parse(out.stdout).pct, 30);
});

test("revert refuses while one of this repo's presets is active", async () => {
  const repo = mkdtempSync(join(tmpdir(), "rt-rev-"));
  mkdirSync(join(repo, ".opencode", "router-profiles", "baseline"), { recursive: true });
  writeFileSync(join(repo, ".opencode", "opencode-model-router.overrides.jsonc"),
    '{\r\n  "presets": { "mix-x-q10": { "fast": { "model": "a" } } }\r\n}\r\n');
  writeFileSync(join(repo, ".opencode", "router-profiles", "baseline", "absent"), "absent\n");
  const out = await dispatch(["revert"], { ...fixtureDeps, repoRoot: repo, stateOverride: { activePreset: "mix-x-q10" } });
  assert.equal(out.code, 3);
  assert.match(out.stderr, /\/preset/);
});

test("revert removes the override file when none existed before", async () => {
  const repo = mkdtempSync(join(tmpdir(), "rt-rev2-"));
  mkdirSync(join(repo, ".opencode", "router-profiles", "baseline"), { recursive: true });
  writeFileSync(join(repo, ".opencode", "opencode-model-router.overrides.jsonc"), "{\r\n}\r\n");
  writeFileSync(join(repo, ".opencode", "router-profiles", "baseline", "absent"), "absent\n");
  const out = await dispatch(["revert"], { ...fixtureDeps, repoRoot: repo, stateOverride: {} });
  assert.equal(out.code, 0);
  assert.equal(existsSync(join(repo, ".opencode", "opencode-model-router.overrides.jsonc")), false);
});

