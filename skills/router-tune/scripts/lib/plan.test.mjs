import { test } from "node:test";
import assert from "node:assert/strict";
import { slugify, presetName, buildPlan, planHash } from "./plan.mjs";

const base = {
  fast: { model: "opencode/hy4-flash-free", costRatio: 1, steps: 30 },
  medium: { model: "opencode-go/deepseek-v4.1-flash", costRatio: 2, steps: 60, variant: "high" },
  heavy: { model: "opencode-go/glm-5.3", costRatio: 8, steps: 120 },
};

const M = (id, inUsd, outUsd, context = 128000) => ({
  provider: "opencode-go", id, configId: `opencode-go/${id}`, inUsd, outUsd,
  blendUsd: Math.round((0.25 * inUsd + 0.75 * outUsd) * 1e6) / 1e6,
  context, tools: true, modalities: ["text"],
});

test("slugify lowercases, drops non-ascii and collapses hyphens", () => {
  assert.equal(slugify("Best UI/UX — +30%"), "best-ui-ux-30");
  assert.equal(slugify("a".repeat(60)).length, 40);
});

test("presetName uses goal for zero and q<pct> otherwise, adding -2 on collision", () => {
  assert.equal(presetName({ focus: "ui", pct: 0, existing: [] }), "mix-ui-goal");
  assert.equal(presetName({ focus: "ui", pct: 30, existing: [] }), "mix-ui-q30");
  assert.equal(presetName({ focus: "ui", pct: 30, existing: ["mix-ui-q30"] }), "mix-ui-q30-2");
});

test("plan copies untouched tiers verbatim and only rewrites the target tier", () => {
  const models = [M("deepseek-v4.1-flash", 0.12, 0.48), M("glm-5.3-flash", 0.15, 0.5)];
  const rows = [{ id: "deepseek-v4.1-flash", rank: 50, focusWeights: {} }, { id: "glm-5.3-flash", rank: 60, focusWeights: {} }];
  const plan = buildPlan({
    request: "ui worth +40%", focus: "ui", pct: 40, tier: "medium",
    activePreset: "myopencode-mix", presets: { "myopencode-mix": base }, fallbackPresets: {},
    models, rows, catalogFetchedAt: "2026-12-13T10:00:00.000Z", catalogSha256: "abc",
  });
  assert.equal(plan.preset, "mix-ui-q40");
  assert.deepEqual(plan.tierConfig.candidates, []);
  assert.equal(plan.tierConfig.model, "opencode-go/glm-5.3-flash");
  assert.equal(plan.tierConfig.variant, "high");
  assert.equal(plan.presetBody.fast.model, "opencode/hy4-flash-free");
  assert.equal(plan.presetBody.heavy.model, "opencode-go/glm-5.3");
  assert.equal(plan.activate, "/preset mix-ui-q40");
  assert.equal(plan.reset, "/preset myopencode-mix");
});

test("plan blocks with rungs when the ceiling buys nothing", () => {
  const models = [M("deepseek-v4.1-flash", 0.12, 0.48), M("glm-5.3", 0.56, 1.76)];
  const rows = [{ id: "deepseek-v4.1-flash", rank: 50, focusWeights: {} }, { id: "glm-5.3", rank: 80, focusWeights: {} }];
  const out = buildPlan({
    request: "x", focus: "general", pct: 30, tier: "medium",
    activePreset: "myopencode-mix", presets: { "myopencode-mix": base }, fallbackPresets: {},
    models, rows, catalogFetchedAt: "t", catalogSha256: "abc",
  });
  assert.equal(out.blocked, "no-upgrade-in-budget");
  assert.equal(out.rungs[0].model.id, "glm-5.3");
});

test("costRatio is derived from the price ratio, not inherited", () => {
  const models = [M("deepseek-v4.1-flash", 0.12, 0.48), M("glm-5.3-flash", 0.15, 0.5)];
  const rows = [{ id: "deepseek-v4.1-flash", rank: 50, focusWeights: {} }, { id: "glm-5.3-flash", rank: 60, focusWeights: {} }];
  const plan = buildPlan({
    request: "ui +40%", focus: "ui", pct: 40, tier: "medium",
    activePreset: "myopencode-mix", presets: { "myopencode-mix": base }, fallbackPresets: {},
    models, rows, catalogFetchedAt: "t", catalogSha256: "abc",
  });
  assert.equal(plan.tierConfig.costRatio, 2.1);
});

test("planHash is stable and 12 hex chars", () => {
  const p = { preset: "mix-ui-q30", pct: 30 };
  assert.equal(planHash(p).length, 12);
  assert.equal(planHash(p), planHash({ pct: 30, preset: "mix-ui-q30" }));
});

test("a cheaper winner keeps its tier band instead of dropping below the free tier", () => {
  const models = [M("deepseek-v4.1-flash", 0.15, 0.6), M("cheap", 0.05, 0.1)];
  const rows = [{ id: "deepseek-v4.1-flash", rank: 50, focusWeights: {} }, { id: "cheap", rank: 60, focusWeights: {} }];
  const plan = buildPlan({
    request: "x", focus: "general", pct: 50, tier: "medium",
    activePreset: "myopencode-mix", presets: { "myopencode-mix": base }, fallbackPresets: {},
    models, rows, catalogFetchedAt: "t", catalogSha256: "abc",
  });
  assert.equal(plan.tierConfig.costRatio, 2);
});

test("plan carries the baseline costRatio so the gate can use it", () => {
  const models = [M("deepseek-v4.1-flash", 0.12, 0.48), M("glm-5.3-flash", 0.15, 0.5)];
  const rows = [{ id: "deepseek-v4.1-flash", rank: 50, focusWeights: {} }, { id: "glm-5.3-flash", rank: 60, focusWeights: {} }];
  const p = buildPlan({
    request: "x", focus: "ui", pct: 40, tier: "medium",
    activePreset: "myopencode-mix", presets: { "myopencode-mix": base }, fallbackPresets: {},
    models, rows, catalogFetchedAt: "t", catalogSha256: "abc",
  });
  assert.equal(p.baseline.costRatio, 2);
  assert.equal(typeof p.winner.blendUsd, "number");
  assert.equal(typeof p.winner.deltaPct, "number");
});

test("refuses to plan when the baseline is not in the ranking table", () => {
  const models = [M("unknown-model", 0.12, 0.48)];
  assert.throws(() => buildPlan({
    request: "x", focus: "ui", pct: 10, tier: "medium",
    activePreset: "myopencode-mix",
    presets: { "myopencode-mix": { ...base, medium: { model: "opencode-go/unknown-model", costRatio: 2 } } },
    fallbackPresets: {}, models, rows: [], catalogFetchedAt: "t", catalogSha256: "abc",
  }), /ranked/);
});

test("fallback target comes from the baseline preset, not a literal", () => {
  const models = [M("deepseek-v4.1-flash", 0.12, 0.48), M("glm-5.3-flash", 0.15, 0.5)];
  const rows = [{ id: "deepseek-v4.1-flash", rank: 50, focusWeights: {} }, { id: "glm-5.3-flash", rank: 60, focusWeights: {} }];
  const p = buildPlan({
    request: "x", focus: "ui", pct: 40, tier: "medium",
    activePreset: "myopencode-mix", presets: { "myopencode-mix": base },
    fallbackPresets: { "myopencode-mix": { opencode: ["custom-go"] } },
    models, rows, catalogFetchedAt: "t", catalogSha256: "abc",
  });
  assert.deepEqual(p.fallbackMapping.opencode, ["custom-go"]);
});
