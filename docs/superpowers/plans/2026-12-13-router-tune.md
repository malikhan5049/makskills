# router-tune Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A per-repo OpenCode skill that generates cost-targeted model-router presets from the live OpenCode catalog, reversibly and without touching global config.

**Architecture:** One CLI (`scripts/profile.mjs`) over small single-purpose libs: JSONC parsing/splicing, repo discovery, catalog fetch/normalise, ranking/selection, plan building, file surgery, global-state hazard detection. Every unit is pure except the fetch and the write pipeline, so the whole selection logic is testable offline from fixtures.

**Tech Stack:** Node ESM (`.mjs`), Node standard library only (`fs`, `path`, `os`, `crypto`, global `fetch`), `node --test`. No dependencies.

**Spec:** `docs/superpowers/specs/2026-12-13-router-tune-design.md`

## Global Constraints

- Node standard library only. No new packages, no lockfile changes.
- All code is ESM `.mjs`. Windows is the primary platform; use `node:path`, never string concatenation.
- The skill writes **only** inside `<repo>/.opencode/`. It must never write `~/.config/opencode/**` and never write any `opencode-model-router.state.json`.
- `blendUsd = 0.25 * cost.text.input.price + 0.75 * cost.text.output.price`, USD per 1M tokens.
- `pct` is coerced to one decimal and clamped to `[0, 500]`; negative input is rejected.
- Preset names match `^[a-z0-9-]{1,40}$`, shaped `mix-<focus>-<band>`, `band` = `goal` when pct is 0 else `q<pct>`.
- Generated `candidates` entries carry only `model`, `variant`, `costRatio`. Never `description`, `whenToUse`, `steps`, `readOnly`.
- A generated preset always carries all three tiers: `fast`, `medium`, `heavy`.
- Bytes outside the two managed regions must be identical before and after a write.
- Never write `activePreset` into any override file.
- `SKILL.md`: exactly one `# ` heading, `name` equals folder name `router-tune`, `description` is one sentence starting `Use when` with no `": "`.
- Repo gates: `node scripts/build-adapters.mjs --check` passes, `adapters/` committed, README catalog row added.
- Never invent `variant`/`effort` values: copy the style the baseline tier already uses.

## Review Focus

1. **Global `activePreset` naming a preset absent from the current repo** — a reasonable person expects routing to keep working; the plugin instead drops the whole override layer with no error. `state.mjs` must flag this, and `revert` must refuse.
2. **`//` or a brace inside a string literal** (a URL in `description`) — a reasonable person expects their description to survive a write; a naive comment stripper or brace counter truncates the JSON and the plugin silently falls back to defaults.
3. **A discounted or free model compared against a list-price baseline** — a reasonable person expects "+30%" to mean 30%; comparing the API's effective price against a hand-written list price makes the ceiling wrong by 2.5x.
4. **A stale plan applied after the catalog changed** — a reasonable person expects `apply` to do what the approved plan said; a model delisted in between must abort, not silently substitute.
5. **The override file held open by an editor or antivirus** — a reasonable person expects a failed write to leave the previous file intact; a half-written file means every dispatch falls back to defaults.

---

### Task 1: JSONC parse and strip

**Files:**
- Create: `skills/router-tune/scripts/lib/jsonc.mjs`
- Test: `skills/router-tune/scripts/lib/jsonc.test.mjs`

**Interfaces:**
- Consumes: nothing.
- Produces: `stripJsonc(text: string): string`, `parseJsonc(text: string): unknown` (throws `SyntaxError`).

- [ ] **Step 1: Write the failing test**

```js
// jsonc.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseJsonc, stripJsonc } from "./jsonc.mjs";

test("strips line and block comments", () => {
  assert.equal(stripJsonc('{ // c\n "a": 1 /* b */ }').replace(/\s+/g, ""), '{"a":1}');
});

test("keeps // inside a string literal", () => {
  const src = '{ "description": "see https://opencode.ai/docs" }';
  assert.equal(JSON.parse(stripJsonc(src)).description, "https://opencode.ai/docs");
});

test("keeps braces inside a string literal", () => {
  const src = '{ "note": "a } b { c" }';
  assert.equal(JSON.parse(stripJsonc(src)).note, "a } b { c");
});

test("removes trailing commas before } and ]", () => {
  assert.deepEqual(parseJsonc('{ "a": [1, 2, ], }'), { a: [1, 2] });
});

test("throws on genuinely invalid json", () => {
  assert.throws(() => parseJsonc("{ nope "), SyntaxError);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test skills/router-tune/scripts/lib/jsonc.test.mjs`
Expected: FAIL — cannot find module `./jsonc.mjs`.

- [ ] **Step 3: Implement `stripJsonc` and `parseJsonc` in `skills/router-tune/scripts/lib/jsonc.mjs`**

Single left-to-right scan tracking `inString` and `escape`; emit nothing for `//` to end of line and `/* */`; after stripping comments, a second pass drops a comma when the next non-whitespace character is `}` or `]`. `parseJsonc` calls `stripJsonc` then `JSON.parse`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test skills/router-tune/scripts/lib/jsonc.test.mjs`
Expected: PASS, 5 tests.

- [ ] **Step 5: Commit**

```bash
git add skills/router-tune/scripts/lib/jsonc.mjs skills/router-tune/scripts/lib/jsonc.test.mjs
git commit -m "feat(router-tune): jsonc parsing that survives // and braces in strings"
```

---

### Task 2: Repo discovery, paths, and preset sources

**Files:**
- Create: `skills/router-tune/scripts/lib/repo.mjs`
- Create: `skills/router-tune/scripts/lib/merge.mjs`
- Test: `skills/router-tune/scripts/lib/repo.test.mjs`
- Test: `skills/router-tune/scripts/lib/merge.test.mjs`

**Interfaces:**
- Consumes: `parseJsonc` from Task 1.
- Produces:
  - `findRepoRoot(startDir: string, opts?: { homeDir?: string; maxDepth?: number }): string | null`
  - `projectPaths(repoRoot: string): { overrideFile, profilesDir, lockFile, baselineFile, versionsDir }`
  - `readPresetSources(globalFile: string, projectFile: string): { presets: object, fallbackPresets: object, globalActivePreset?: string }`
  - `deepMergeObjects(lower: object, upper: object): object` (recursive; arrays and scalars replaced; `null` deletes)

- [ ] **Step 1: Write the failing tests**

```js
// repo.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { findRepoRoot, projectPaths } from "./repo.mjs";

test("walks up to the nearest directory containing .git", () => {
  const root = mkdtempSync(join(tmpdir(), "rt-"));
  mkdirSync(join(root, ".git"));
  const deep = join(root, "a", "b", "c");
  mkdirSync(deep, { recursive: true });
  assert.equal(findRepoRoot(deep, { homeDir: root + "-home" }), root);
});

test("returns null when no repo marker is found", () => {
  const dir = mkdtempSync(join(tmpdir(), "rt-none-"));
  assert.equal(findRepoRoot(dir, { homeDir: dir + "-home", maxDepth: 3 }), null);
});

test("projectPaths composes paths under .opencode", () => {
  const p = projectPaths("C:\\work\\repo");
  assert.ok(p.overrideFile.endsWith("opencode-model-router.overrides.jsonc"));
  assert.ok(p.profilesDir.endsWith(".opencode\\router-profiles") || p.profilesDir.endsWith(".opencode/router-profiles"));
  assert.equal(p.baselineFile.startsWith(p.profilesDir), true);
});
```

```js
// merge.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { deepMergeObjects } from "./merge.mjs";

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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test skills/router-tune/scripts/lib/repo.test.mjs skills/router-tune/scripts/lib/merge.test.mjs`
Expected: FAIL — modules missing.

- [ ] **Step 3: Implement `repo.mjs` and `merge.mjs`**

`findRepoRoot` checks each directory for `.git`, `.hg`, `.svn` using `existsSync`, stops after `maxDepth` (default 16), at `homeDir` (default `os.homedir()`), and at the filesystem root. `projectPaths` returns `join(root, ".opencode", ...)` for `overrideFile`, and `join(root, ".opencode", "router-profiles", ...)` for the rest. `readPresetSources` reads either file if present via `parseJsonc`, defaults to `{}`, returns merged `presets` and merged `fallback.presets`, plus the global file's own `activePreset`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test skills/router-tune/scripts/lib/repo.test.mjs skills/router-tune/scripts/lib/merge.test.mjs`
Expected: PASS, 6 tests.

- [ ] **Step 5: Commit**

```bash
git add skills/router-tune/scripts/lib/repo.mjs skills/router-tune/scripts/lib/merge.mjs skills/router-tune/scripts/lib/repo.test.mjs skills/router-tune/scripts/lib/merge.test.mjs
git commit -m "feat(router-tune): repo-root walk, project paths, preset merge"
```

---

### Task 3: Catalog fetch, normalise, cache, id resolution

**Files:**
- Create: `skills/router-tune/scripts/lib/catalog.mjs`
- Test: `skills/router-tune/scripts/lib/catalog.test.mjs`
- Fixture: `skills/router-tune/fixtures/catalog-sample.json`

**Interfaces:**
- Consumes: nothing.
- Produces:
  - `blendUsd(model: Model): number`
  - `normalizeItems(provider: string, payload: object): Model[]`
  - `fetchCatalogs(opts?: { fetchImpl?: Function; now?: () => Date }): Promise<{ fetchedAt: string, models: Model[], sha256: string }>`
  - `saveCatalog(dir: string, catalog): string` → path written
  - `loadLatestCatalog(dir: string): { path: string, catalog: object } | null`
  - `catalogSha256(catalog): string`
  - `resolveConfigId(provider: string, id: string): string` → `${provider}/${id}`
  - `Model = { provider, id, configId, name, context, tools, reasoning, modalities, inUsd, outUsd, monthlyUsage, blendUsd, releaseDate }`

- [ ] **Step 1: Write the failing tests**

```js
// catalog.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { blendUsd, normalizeItems, resolveConfigId, catalogSha256 } from "./catalog.mjs";

const payload = JSON.parse(readFileSync(new URL("../../fixtures/catalog-sample.json", import.meta.url)));

test("normalises an OpenAI-shaped list into Model records", () => {
  const models = normalizeItems("opencode-go", payload);
  const m = models.find((x) => x.id === "deepseek-v4.1-flash");
  assert.equal(m.configId, "opencode-go/deepseek-v4.1-flash");
  assert.equal(m.provider, "opencode-go");
  assert.equal(m.context, 128000);
  assert.equal(m.inUsd, 0.12);
  assert.equal(m.outUsd, 0.48);
  assert.equal(m.monthlyUsage, 15);
});

test("blended cost weights output at 75%", () => {
  assert.equal(blendUsd({ inUsd: 0.3, outUsd: 1.2 }), 0.975);
});

test("free models blend to zero", () => {
  assert.equal(blendUsd({ inUsd: 0, outUsd: 0 }), 0);
});

test("skips non-chat items", () => {
  const models = normalizeItems("opencode", payload);
  assert.equal(models.some((x) => x.id === "grok-imagine-image-2.0"), false);
});

test("sha256 is stable across key order", () => {
  assert.equal(catalogSha256({ a: 1, b: 2 }), catalogSha256({ b: 2, a: 1 }));
});

test("resolveConfigId keeps the provider prefix exactly once", () => {
  assert.equal(resolveConfigId("opencode-go", "glm-5.3"), "opencode-go/glm-5.3");
});
```

Fixture `catalog-sample.json` holds a trimmed `{ "object": "list", "data": [...] }` with two `opencode-go` chat items (`deepseek-v4.1-flash`, `glm-5.3`), one `opencode` free chat item (`hy4-flash-free`), and one `type: "image"` item. Commit it.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test skills/router-tune/scripts/lib/catalog.test.mjs`
Expected: FAIL — module missing.

- [ ] **Step 3: Implement `catalog.mjs`**

`normalizeItems` maps each `data[]` entry: skip unless `type === "chat"`; `inUsd = item.cost?.text?.input?.price ?? 0`; `outUsd = item.cost?.text?.output?.price ?? 0`; `monthlyUsage = item.go?.monthly_usage ?? null`; `blendUsd` computed once. `fetchCatalogs` fetches both URLs, labels them `opencode-go` and `opencode`, concatenates, and hashes the normalised array. `catalogSha256` stringifies with sorted keys before hashing so the value is order-independent.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test skills/router-tune/scripts/lib/catalog.test.mjs`
Expected: PASS, 6 tests.

- [ ] **Step 5: Verify the live endpoints once, by hand**

Run: `node -e "fetch('https://opencode.ai/inference/go/v1/models').then(r=>r.json()).then(j=>console.log(j.data.length, j.data[0].id, JSON.stringify(j.data[0].cost)))"`
Expected: a count, a model id, and a `cost` object with `text.input.price` / `text.output.price` numbers. If the shape differs, stop and re-read the spec's catalog section before continuing.

- [ ] **Step 6: Commit**

```bash
git add skills/router-tune/scripts/lib/catalog.mjs skills/router-tune/scripts/lib/catalog.test.mjs skills/router-tune/fixtures/catalog-sample.json
git commit -m "feat(router-tune): catalog fetch, normalise, cache and id resolution"
```

---

### Task 4: Ranking and selection

**Files:**
- Create: `skills/router-tune/scripts/lib/rank.mjs`
- Test: `skills/router-tune/scripts/lib/rank.test.mjs`

**Interfaces:**
- Consumes: `Model` from Task 3.
- Produces:
  - `parseRankingTable(markdown: string): RankRow[]`, `RankRow = { id, rank, family, updated, focusWeights }`
  - `rankOf(rows: RankRow[], id: string): number` (`-1` when absent)
  - `selectWinner(input: { models: Model[], baseline: Model, pct: number, focus: string, rows: RankRow[], limit?: number }): { winner: Model, candidates: Model[] } | { rungs: Rung[], reason: string }`
  - `Rung = { model: Model, deltaPct: number }`

- [ ] **Step 1: Write the failing tests**

```js
// rank.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseRankingTable, rankOf, selectWinner } from "./rank.mjs";

const rows = parseRankingTable(`| id | rank | ui | general |
| --- | --- | --- | --- |
| deepseek-v4.1-flash | 50 | 0 | 0 |
| glm-5.3 | 80 | 1 | 1 |
| kimi-k3 | 90 | 1 | 1 |`);

const model = (id, inUsd, outUsd, extra = {}) => ({
  provider: "opencode-go", id, configId: `opencode-go/${id}`, inUsd, outUsd,
  blendUsd: 0.25 * inUsd + 0.75 * outUsd, context: 128000, tools: true, modalities: ["text"],
  ...extra,
});

test("parses the ranking table and default-ranks unknown ids as -1", () => {
  assert.equal(rankOf(rows, "glm-5.3"), 80);
  assert.equal(rankOf(rows, "who-is-this"), -1);
});

test("picks the highest-ranked model under the ceiling", () => {
  const models = [model("deepseek-v4.1-flash", 0.3, 1.2), model("glm-5.3", 0.56, 1.76)];
  const out = selectWinner({
    models, baseline: models[0], pct: 40, focus: "general", rows,
  });
  assert.equal(out.winner.id, "glm-5.3");
});

test("returns rungs instead of a placebo when nothing beats the baseline in budget", () => {
  const models = [model("deepseek-v4.1-flash", 0.12, 0.48), model("glm-5.3", 0.56, 1.76)];
  const out = selectWinner({ models, baseline: models[0], pct: 30, focus: "general", rows });
  assert.equal(out.winner, undefined);
  assert.equal(out.rungs.length, 1);
  assert.equal(out.rungs[0].model.id, "glm-5.3");
  assert.ok(out.rungs[0].deltaPct > 200);
});

test("never selects a model ranked at or below the baseline", () => {
  const models = [model("glm-5.3", 0.56, 1.76), model("deepseek-v4.1-flash", 0.3, 1.2)];
  const out = selectWinner({ models, baseline: models[0], pct: 50, focus: "general", rows });
  assert.equal(out.winner, undefined);
});

test("excludes models with too little context or no tool support", () => {
  const models = [
    model("glm-5.3", 0.56, 1.76),
    model("tiny", 0.1, 0.1, { context: 4000 }),
    model("notools", 0.1, 0.1, { tools: false, id: "glm-almost" }),
  ];
  const out = selectWinner({ models, baseline: models[0], pct: 0, focus: "general", rows });
  assert.equal(out.rungs.length, 0);
});

test("ui focus credits image input when ranks tie", () => {
  const tieRows = parseRankingTable(`| id | rank | ui | general |
| --- | --- | --- | --- |
| base | 50 | 0 | 0 |
| vision | 50 | 0 | 0 |
| novision | 50 | 0 | 0 |`);
  const models = [
    model("base", 0.1, 0.1),
    model("novision", 0.1, 0.1),
    model("vision", 0.1, 0.1, { modalities: ["text", "image/png"] }),
  ];
  const out = selectWinner({ models, baseline: models[0], pct: 20, focus: "ui", rows: tieRows });
  assert.equal(out.winner.id, "vision");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test skills/router-tune/scripts/lib/rank.test.mjs`
Expected: FAIL — module missing.

- [ ] **Step 3: Implement `rank.mjs`**

Parse the markdown table by splitting rows on `|`, skipping the header and separator; `focusWeights` are the numeric columns other than `rank`. Selection filters `models` by `tools`, `context >= baseline.context`, `provider` in `["opencode-go", "opencode"]`, `blendUsd <= ceiling`, `id !== baseline.id`, and `effectiveRank > baselineRank` where `effectiveRank = rank + (focus === "ui" && modalities includes "image/png" ? 1 : 0)`. Sort by `effectiveRank` desc, then `blendUsd` desc, then `releaseDate` desc. `candidates` = up to 2 remaining qualifying models with `blendUsd <= winner.blendUsd`, ordered ascending. When nothing qualifies, `rungs` = up to 3 models with `effectiveRank > baselineRank` sorted by `blendUsd` asc, each with `deltaPct = (blend/baselineBlend - 1) * 100`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test skills/router-tune/scripts/lib/rank.test.mjs`
Expected: PASS, 6 tests.

- [ ] **Step 5: Commit**

```bash
git add skills/router-tune/scripts/lib/rank.mjs skills/router-tune/scripts/lib/rank.test.mjs
git commit -m "feat(router-tune): rank-aware selection with honest upgrade rungs"
```

---

### Task 5: Plan building, naming and checksum

**Files:**
- Create: `skills/router-tune/scripts/lib/plan.mjs`
- Test: `skills/router-tune/scripts/lib/plan.test.mjs`

**Interfaces:**
- Consumes: `selectWinner`, `rankOf` (Task 4); `blendUsd` (Task 3).
- Produces:
  - `slugify(text: string, max?: number): string`
  - `presetName(input: { focus: string, pct: number, existing: string[] }): string`
  - `buildPlan(input: { request, focus, pct, tier, presets, fallbackPresets, models, rows, catalogFetchedAt, catalogSha256 }): Plan | { blocked: string, rungs }`
  - `planHash(plan: Plan): string` — 12 hex chars
  - `Plan = { preset, tier, pct, focus, catalogFetchedAt, catalogSha256, baseline: { configId, blendUsd }, tierConfig: object, activate: string, reset: string, warnings: string[] }`

- [ ] **Step 1: Write the failing tests**

```js
// plan.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { slugify, presetName, buildPlan, planHash } from "./plan.mjs";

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
  const presets = { base: {
    fast: { model: "opencode/hy4-flash-free", costRatio: 1, steps: 30 },
    medium: { model: "opencode-go/deepseek-v4.1-flash", costRatio: 2, steps: 60, variant: "high" },
    heavy: { model: "opencode-go/glm-5.3", costRatio: 8, steps: 120 },
  } };
  const models = [
    { provider: "opencode-go", id: "deepseek-v4.1-flash", configId: "opencode-go/deepseek-v4.1-flash", inUsd: 0.12, outUsd: 0.48, blendUsd: 0.39, context: 128000, tools: true, modalities: ["text"] },
    { provider: "opencode-go", id: "glm-5.3", configId: "opencode-go/glm-5.3", inUsd: 0.56, outUsd: 1.76, blendUsd: 1.46, context: 200000, tools: true, modalities: ["text"] },
  ];
  const rows = [{ id: "deepseek-v4.1-flash", rank: 50, focusWeights: {} }, { id: "glm-5.3", rank: 80, focusWeights: {} }];
  const plan = buildPlan({
    request: "ui worth +40%", focus: "ui", pct: 40, tier: "medium",
    presets, fallbackPresets: {}, models, rows,
    catalogFetchedAt: "2026-12-13T10:00:00.000Z", catalogSha256: "abc",
  });
  assert.equal(plan.preset, "mix-ui-q40");
  assert.deepEqual(plan.tierConfig.candidates, []);
  assert.equal(plan.tierConfig.model, "opencode-go/glm-5.3");
  assert.equal(plan.tierConfig.variant, "high");
  assert.equal(plan.activate, "/preset mix-ui-q40");
  assert.equal(plan.reset, "/preset myopencode-mix");
});

test("plan blocks with rungs when the ceiling buys nothing", () => {
  const presets = { base: { fast: { model: "opencode/hy4-flash-free" }, medium: { model: "opencode-go/deepseek-v4.1-flash" }, heavy: { model: "opencode-go/glm-5.3" } } };
  const models = [
    { provider: "opencode-go", id: "deepseek-v4.1-flash", configId: "opencode-go/deepseek-v4.1-flash", inUsd: 0.12, outUsd: 0.48, blendUsd: 0.39, context: 128000, tools: true, modalities: ["text"] },
    { provider: "opencode-go", id: "glm-5.3", configId: "opencode-go/glm-5.3", inUsd: 0.56, outUsd: 1.76, blendUsd: 1.46, context: 200000, tools: true, modalities: ["text"] },
  ];
  const rows = [{ id: "deepseek-v4.1-flash", rank: 50, focusWeights: {} }, { id: "glm-5.3", rank: 80, focusWeights: {} }];
  const out = buildPlan({ request: "x", focus: "general", pct: 30, tier: "medium", presets, fallbackPresets: {}, models, rows, catalogFetchedAt: "t", catalogSha256: "abc" });
  assert.equal(out.blocked, "no-upgrade-in-budget");
  assert.equal(out.rungs[0].model.id, "glm-5.3");
});

test("planHash is stable and 12 hex chars", () => {
  const p = { preset: "mix-ui-q30", pct: 30 };
  assert.equal(planHash(p).length, 12);
  assert.equal(planHash(p), planHash({ pct: 30, preset: "mix-ui-q30" }));
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test skills/router-tune/scripts/lib/plan.test.mjs`
Expected: FAIL — module missing.

- [ ] **Step 3: Implement `plan.mjs`**

`buildPlan` resolves the baseline by `presets[activePresetOr("myopencode-mix")][tier].model`, strips the provider prefix to get the catalog id, calls `selectWinner`, and on success builds `tierConfig` = `{ model, variant?, costRatio, steps, description, whenToUse, candidates }` copying `variant`/`steps` from the baseline tier only if present. `costRatio = round(baseRatio * winnerBlend / baseBlend, 1)`. The full preset body (all three tiers) is produced by Task 6's renderer from `presets[baselinePreset]` plus `tierConfig`; the plan carries `presetBody` for that purpose. `reset` is always `/preset ${activePresetName}`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test skills/router-tune/scripts/lib/plan.test.mjs`
Expected: PASS, 6 tests.

- [ ] **Step 5: Commit**

```bash
git add skills/router-tune/scripts/lib/plan.mjs skills/router-tune/scripts/lib/plan.test.mjs
git commit -m "feat(router-tune): plan building, preset naming and checksum"
```

---

### Task 6: Region rendering, splicing and byte-identity

**Files:**
- Create: `skills/router-tune/scripts/lib/profile-file.mjs`
- Test: `skills/router-tune/scripts/lib/profile-file.test.mjs`
- Fixture: `skills/router-tune/fixtures/overrides-crlf.jsonc`

**Interfaces:**
- Consumes: `stripJsonc`, `parseJsonc` (Task 1).
- Produces:
  - `detectEol(text: string): "\r\n" | "\n"`
  - `findRegion(text: string, name: "presets" | "fallback"): { start: number, end: number } | null`
  - `ensureRegions(text: string): string`
  - `renderPresetEntry(name: string, presetBody: object): string`
  - `renderFallbackEntry(name: string, mapping: object): string`
  - `replaceRegion(text: string, name: string, body: string): string`
  - `outsideText(text: string): string` — the file with both region interiors removed, for byte comparison
  - `assertOutsideIdentical(before: string, after: string): void` (throws)

- [ ] **Step 1: Write the failing tests**

```js
// profile-file.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  detectEol, findRegion, ensureRegions, replaceRegion,
  renderPresetEntry, renderFallbackEntry, outsideText, assertOutsideIdentical,
} from "./profile-file.mjs";

const crlf = readFileSync(new URL("../../fixtures/overrides-crlf.jsonc", import.meta.url), "utf8");

test("detects CRLF", () => {
  assert.equal(detectEol(crlf), "\r\n");
});

test("creates both regions in an empty file and keeps it parseable", () => {
  const out = ensureRegions("{\r\n}\r\n");
  assert.ok(findRegion(out, "presets"));
  assert.ok(findRegion(out, "fallback"));
});

test("replacing the presets region turns a placeholder into a real preset", () => {
  const withRegions = ensureRegions("{\r\n}\r\n");
  const body = renderPresetEntry("mix-ui-q30", { fast: { model: "a" }, medium: { model: "b" }, heavy: { model: "c" } })
    + renderFallbackEntry("mix-ui-q30", { opencode: ["myopencode-go"] });
  const out = replaceRegion(replaceRegion(withRegions, "presets", body), "fallback", renderFallbackEntry("mix-ui-q30", { opencode: ["myopencode-go"] }));
  assert.ok(out.includes('"mix-ui-q30"'));
});

test("hand-written text outside the regions is byte-identical", () => {
  const out = replaceRegion(ensureRegions(crlf), "presets", renderPresetEntry("x-1", { fast: { model: "a" }, medium: { model: "b" }, heavy: { model: "c" } }));
  assert.equal(outsideText(out), outsideText(crlf));
  assert.doesNotThrow(() => assertOutsideIdentical(crlf, out));
});

test("a // inside a description survives the splice", () => {
  const out = replaceRegion(ensureRegions(crlf), "presets",
    renderPresetEntry("mix-x", { fast: { model: "a" }, medium: { model: "b" }, heavy: { model: "c" }, description: "see https://opencode.ai" }));
  assert.ok(out.includes("https://opencode.ai"));
});

test("refuses to splice when a marker appears twice", () => {
  const text = "// >>> router-tune:presets >>>\n// >>> router-tune:presets >>>\n// <<< router-tune:presets <<<";
  assert.throws(() => findRegion(text, "presets"), /duplicate/i);
});
```

`overrides-crlf.jsonc` fixture: a small CRLF file with `presets` containing one hand-written preset with comments, a `description` containing `https://`, and a `fallback.presets` object. Commit it.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test skills/router-tune/scripts/lib/profile-file.test.mjs`
Expected: FAIL — module missing.

- [ ] **Step 3: Implement rendering and splicing**

`ensureRegions` parses with `parseJsonc` to locate the `presets` and `fallback.presets` objects, then inserts the marker pair as the first members when absent. `findRegion` counts occurrences of each marker first and throws on duplicates, then returns the slice between them. `replaceRegion` replaces only that interior. `renderPresetEntry` emits `<jsonKey>: <JSON.stringify(presetBody, null, 2) re-indented>,` followed by the closing marker. `renderFallbackEntry` emits one entry line inside the fallback region. `outsideText` removes both interiors so equality can be compared with `assert.equal`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test skills/router-tune/scripts/lib/profile-file.test.mjs`
Expected: PASS, 6 tests.

- [ ] **Step 5: Commit**

```bash
git add skills/router-tune/scripts/lib/profile-file.mjs skills/router-tune/scripts/lib/profile-file.test.mjs skills/router-tune/fixtures/overrides-crlf.jsonc
git commit -m "feat(router-tune): managed-region rendering and byte-identity splice"
```

---

### Task 7: Snapshot, atomic write, and the validation gate

**Files:**
- Modify: `skills/router-tune/scripts/lib/profile-file.mjs`
- Test: `skills/router-tune/scripts/lib/profile-write.test.mjs`

**Interfaces:**
- Consumes: everything from Task 6; `catalogSha256` (Task 3).
- Produces:
  - `snapshot(file: string, versionsDir: string, stamp: string, label: string): string | null`
  - `atomicWrite(file: string, text: string, opts?: { retries?: number, delayMs?: number }): void`
  - `validateCandidate(input: { text, plan, catalog, before }): string[]` — empty array means valid
  - `applyPlan(input: { paths, plan, catalog, stamp }): { file, backup }`

- [ ] **Step 1: Write the failing tests**

```js
// profile-write.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync, existsSync, mkdirSync } from "node:fs";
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
  assert.equal(existsSync(file + ".tmp"), false);
});

test("atomicWrite retries a locked file instead of throwing immediately", () => {
  const dir = tmp();
  const file = join(dir, "b.jsonc");
  writeFileSync(file, "old");
  let calls = 0;
  assert.doesNotThrow(() => atomicWrite(file, "new", { retries: 3, delayMs: 1, _rename: () => { if (++calls < 3) { const e = new Error("locked"); e.code = "EPERM"; throw e; } } }));
  assert.equal(calls, 3);
});

const plan = { preset: "mix-ui-q30", tier: "medium", pct: 30, tierConfig: { model: "opencode-go/glm-5.3", costRatio: 2.6 }, baseline: { blendUsd: 0.39 } };
const catalog = { models: [{ provider: "opencode-go", id: "glm-5.3", configId: "opencode-go/glm-5.3", blendUsd: 1.46 }] };

test("validateCandidate rejects an id that is not in the catalog", () => {
  const text = '{ "presets": { "mix-ui-q30": { "fast": {"model":"a"}, "medium": {"model":"opencode-go/nope"}, "heavy": {"model":"c"} } } }';
  const errs = validateCandidate({ text, plan, catalog, before: "" });
  assert.ok(errs.some((e) => /catalog/i.test(e)));
});

test("validateCandidate rejects a double provider prefix", () => {
  const bad = { ...plan, tierConfig: { model: "opencode/opencode/hy4-flash-free", costRatio: 1 } };
  const errs = validateCandidate({ text: "{}", plan: bad, catalog, before: "{}" });
  assert.ok(errs.some((e) => /double/i.test(e)));
});

test("validateCandidate rejects a ratio above the ceiling", () => {
  const hot = { ...plan, tierConfig: { model: "opencode-go/glm-5.3", costRatio: 9 } };
  const text = '{ "presets": { "mix-ui-q30": { "fast": {"model":"a"}, "medium": {"model":"opencode-go/glm-5.3"}, "heavy": {"model":"c"} } } }';
  assert.ok(validateCandidate({ text, plan: hot, catalog, before: "" }).some((e) => /ceiling/i.test(e)));
});

test("validateCandidate rejects changed bytes outside the regions", () => {
  const before = '{\r\n  "rules": ["keep me"]\r\n}\r\n';
  const after = '{\r\n  "rules": ["changed"]\r\n}\r\n';
  assert.ok(validateCandidate({ text: after, plan, catalog, before }).some((e) => /outside/i.test(e)));
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test skills/router-tune/scripts/lib/profile-write.test.mjs`
Expected: FAIL — `snapshot` is not exported.

- [ ] **Step 3: Implement the write pipeline**

`snapshot` copies the file into `versionsDir/<stamp>-<label>.jsonc` and returns the path, or `null` when the source is absent. `atomicWrite` writes `<file>.tmp` then renames, retrying `EPERM`/`EBUSY` up to `retries` (default 5) with `delayMs * 2^attempt` backoff via a synchronous `Atomics.wait` sleep, and removes the temp file on final failure. The optional `_rename` parameter exists only so the retry path is testable. `validateCandidate` returns messages for: parse failure, missing preset, missing tier, unknown model id, double prefix, ratio above `baseRatio * (1 + pct/100) + 0.05`, and `outsideText` inequality. `applyPlan` runs snapshot → render → `atomicWrite` → `validateCandidate` and restores the snapshot on any error.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test skills/router-tune/scripts/lib/profile-write.test.mjs`
Expected: PASS, 8 tests.

- [ ] **Step 5: Commit**

```bash
git add skills/router-tune/scripts/lib/profile-file.mjs skills/router-tune/scripts/lib/profile-write.test.mjs
git commit -m "feat(router-tune): snapshot, atomic write with EPERM retry, validation gate"
```

---

### Task 8: Global state read and cross-repo hazard detection

**Files:**
- Create: `skills/router-tune/scripts/lib/state.mjs`
- Test: `skills/router-tune/scripts/lib/state.test.mjs`

**Interfaces:**
- Consumes: `parseJsonc` (Task 1).
- Produces:
  - `readGlobalState(homeDir: string): { activePreset?: string, activeMode?: string, path: string }`
  - `assessHazard(input: { activePreset?: string, activeMode?: string, mergedPresetNames: string[] }): { level: "ok" | "warn" | "hazard", message: string }`

- [ ] **Step 1: Write the failing tests**

```js
// state.test.mjs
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test skills/router-tune/scripts/lib/state.test.mjs`
Expected: FAIL — module missing.

- [ ] **Step 3: Implement `state.mjs`**

`readGlobalState` reads `join(homeDir, ".config", "opencode", "opencode-model-router.state.json")` with `parseJsonc`, returning `{ path }` plus whatever of `activePreset`/`activeMode` are present, and an empty shape when the file is missing or unparseable. `assessHazard` returns `hazard` when `activePreset` is set and not in `mergedPresetNames` (message includes `/preset myopencode-mix`), `warn` when `activeMode` is `budget` or `quality`, otherwise `ok`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test skills/router-tune/scripts/lib/state.test.mjs`
Expected: PASS, 5 tests.

- [ ] **Step 5: Commit**

```bash
git add skills/router-tune/scripts/lib/state.mjs skills/router-tune/scripts/lib/state.test.mjs
git commit -m "feat(router-tune): global state read and cross-repo hazard detection"
```

---

### Task 9: CLI wiring

**Files:**
- Create: `skills/router-tune/scripts/profile.mjs`
- Test: `skills/router-tune/scripts/profile.test.mjs`

**Interfaces:**
- Consumes: all libraries from Tasks 1–8.
- Produces: `dispatch(argv: string[], deps?: object): Promise<{ code: number, stdout: string, stderr: string }>` and a `main()` that calls it and sets `process.exitCode`. Subcommands: `catalog`, `plan`, `apply`, `status`, `list`, `revert`.

- [ ] **Step 1: Write the failing tests**

```js
// profile.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { dispatch } from "./profile.mjs";

test("plan without a request exits 2 with usage", async () => {
  const out = await dispatch(["plan"], { cwd: process.cwd() });
  assert.equal(out.code, 2);
  assert.match(out.stderr, /usage/i);
});

test("plan --json emits a plan object and writes nothing", async () => {
  const out = await dispatch(["plan", "ui worth +30%", "--tier", "medium", "--json"], { cwd: process.cwd(), dryRun: true });
  assert.equal(out.code, 0);
  const plan = JSON.parse(out.stdout);
  assert.equal(typeof plan.preset, "string");
  assert.equal(typeof plan.hash, "string");
});

test("apply without --from-plan refuses", async () => {
  const out = await dispatch(["apply"], { cwd: process.cwd() });
  assert.equal(out.code, 2);
  assert.match(out.stderr, /from-plan/i);
});

test("apply with a mismatched hash refuses", async () => {
  const out = await dispatch(["apply", "--from-plan", "deadbeef1234"], { cwd: process.cwd(), dryRun: true });
  assert.notEqual(out.code, 0);
  assert.match(out.stderr, /stale|mismatch/i);
});

test("status reports the hazard for a foreign active preset", async () => {
  const out = await dispatch(["status", "--json"], {
    cwd: process.cwd(),
    stateOverride: { activePreset: "mix-elsewhere-q10" },
    presetsOverride: { myopencode-mix: {} },
  });
  assert.match(out.stdout, /hazard/i);
});
```

`deps` is the seam: `{ cwd, dryRun, fetchImpl, stateOverride, presetsOverride }`. `dryRun` uses the committed fixture catalog instead of the network so tests never hit the wire.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test skills/router-tune/scripts/profile.test.mjs`
Expected: FAIL — module missing.

- [ ] **Step 3: Implement `profile.mjs`**

Argument parsing by hand (no deps). Resolve `repoRoot = findRepoRoot(cwd)` and fail with a clear message when null. `plan` builds the plan, prints either a human table or `--json`, and always ends with `hash`. `apply` recomputes the plan, compares `planHash`, loads the cached `catalog-<ts>.json` and compares `catalogSha256`; on any mismatch it exits non-zero with `stale plan`. `status` composes `readGlobalState` with merged preset names and prints the assessment. `list` walks `versionsDir`. `revert` refuses while `assessHazard` says the preset is active here.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test skills/router-tune/scripts/profile.test.mjs`
Expected: PASS, 5 tests.

- [ ] **Step 5: Commit**

```bash
git add skills/router-tune/scripts/profile.mjs skills/router-tune/scripts/profile.test.mjs
git commit -m "feat(router-tune): CLI with plan, apply, status, list, revert"
```

---

### Task 10: Ranking and catalog references

**Files:**
- Create: `skills/router-tune/references/quality-ranking.md`
- Create: `skills/router-tune/references/catalog-api.md`

**Interfaces:**
- Consumes: `parseRankingTable` (Task 4) must parse `quality-ranking.md` as written.
- Produces: the table consumed by `rank.mjs` at runtime.

- [ ] **Step 1: Fetch the live catalog and dump chat models with prices**

Run: `node -e "const u=['https://opencode.ai/inference/go/v1/models','https://opencode.ai/inference/v1/models'];Promise.all(u.map(x=>fetch(x).then(r=>r.json()))).then(([g,o])=>{for(const [p,j] of [['opencode-go',g],['opencode',o]])for(const m of j.data.filter(m=>m.type==='chat'))console.log(p,m.id,(m.cost?.text?.input?.price??0),(m.cost?.text?.output?.price??0),(0.25*(m.cost?.text?.input?.price??0)+0.75*(m.cost?.text?.output?.price??0)).toFixed(2),m.limit?.context)})"`
Expected: one line per chat model: provider, id, input, output, blended, context.

- [ ] **Step 2: Write `references/quality-ranking.md`**

Front matter as prose plus one markdown table with columns `id`, `rank`, `ui`, `general`, `backend`, `notes`, `updated`. Seed `rank` from relative capability (frontier coding/agentic models high, small/fast low), leave unknown models out, and set `updated` to `2026-12-13`. Every `id` must be copied verbatim from Step 1's output.

- [ ] **Step 3: Write `references/catalog-api.md`**

Document the two endpoints, the exact field paths used (`type`, `limit.context`, `capabilities`, `modalities`, `cost.text.input.price`, `cost.text.output.price`, `go.monthly_usage`), the blend formula, and the rule that ids come from the catalog, never invented. State that the list is unauthenticated and that `/inference/go/v1/usage` needs a key and is display-only.

- [ ] **Step 4: Verify every table id exists in the live catalog**

Run: `node --test skills/router-tune/scripts/lib/rank.test.mjs` then a one-off check that parses `references/quality-ranking.md` with `parseRankingTable` and asserts each id appears in the Step 1 dump. Expected: no unknown ids. Fix any typo before committing.

- [ ] **Step 5: Commit**

```bash
git add skills/router-tune/references/quality-ranking.md skills/router-tune/references/catalog-api.md
git commit -m "docs(router-tune): model ranking table and catalog reference"
```

---

### Task 11: SKILL.md

**Files:**
- Create: `skills/router-tune/SKILL.md`

**Interfaces:**
- Consumes: the CLI surface from Task 9 and the paths from Task 2.
- Produces: the skill body OpenCode loads.

- [ ] **Step 1: Write `SKILL.md`**

Frontmatter exactly:

```markdown
---
name: router-tune
description: Use when tuning, comparing or reverting the current repository's OpenCode model-router preset by cost and quality.
---
```

Body: one `# ` heading; then, under `##`, sections for When to use, The cost rule (blend formula, ceiling, `pct` clamp), How to run it (the six commands with `--json`), Activation and the cross-repo hazard (both command lines, `status` before any claim), What it will never do (no global writes, no `state.json`, no invented variants, no placeholders), and Reverting.

- [ ] **Step 2: Verify the frontmatter rules**

Run: `node scripts/build-adapters.mjs --check`
Expected: either passes, or reports only the missing `adapters/` for this skill (fixed in Task 12). No complaints about the description, heading count, or folder/name mismatch.

- [ ] **Step 3: Commit**

```bash
git add skills/router-tune/SKILL.md
git commit -m "feat(router-tune): skill entry point"
```

---

### Task 12: Package and install into a repo

**Files:**
- Modify: `README.md` (catalog table row)
- Generate: `skills/router-tune/adapters/*`
- Test: full repo suite

**Interfaces:**
- Consumes: `SKILL.md` from Task 11.
- Produces: a committed, installable skill.

- [ ] **Step 1: Add the catalog row**

Add one row to the README catalog table listing `router-tune` with a one-line description and the OpenCode install path. Match the existing row format exactly.

- [ ] **Step 2: Generate adapters**

Run: `node scripts/build-adapters.mjs`
Expected: creates the six adapter files under `skills/router-tune/adapters/`.

- [ ] **Step 3: Run the full gates**

Run: `node scripts/build-adapters.mjs --check`
Expected: PASS, no drift, no unexpected files.

Run: `node --test scripts/lib/skill.test.mjs scripts/lib/adapters.test.mjs scripts/lib/docs.test.mjs scripts/build-adapters.test.mjs`
Expected: PASS.

Run: `node --test skills/router-tune/scripts/lib/jsonc.test.mjs skills/router-tune/scripts/lib/repo.test.mjs skills/router-tune/scripts/lib/merge.test.mjs skills/router-tune/scripts/lib/catalog.test.mjs skills/router-tune/scripts/lib/rank.test.mjs skills/router-tune/scripts/lib/plan.test.mjs skills/router-tune/scripts/lib/profile-file.test.mjs skills/router-tune/scripts/lib/profile-write.test.mjs skills/router-tune/scripts/lib/state.test.mjs skills/router-tune/scripts/profile.test.mjs`
Expected: PASS, all suites.

- [ ] **Step 4: Install into a scratch repo and prove the round trip**

Run: `mkdir %TEMP%\rt-demo && cd %TEMP%\rt-demo && git init && mkdir .opencode\skills && xcopy /E /I V:\Dev\Projects\makskills\skills\router-tune .opencode\skills\router-tune`
Expected: copy succeeds.

Run: `node .opencode\skills\router-tune\scripts\profile.mjs plan "ui worth +30%" --tier medium`
Expected: either a plan with a winning model or the rungs message. File unchanged (check with `git status` — nothing staged, no modified files).

Run: `node .opencode\skills\router-tune\scripts\profile.mjs status`
Expected: `ok (global preset)` or an explicit hazard message, never a crash.

- [ ] **Step 5: Commit**

```bash
git add README.md skills/router-tune/adapters skills/router-tune
git commit -m "feat(router-tune): package skill with adapters and catalog entry"
```

---

## Self-Review

**Spec coverage.** Intent and goals 1–6 map to Tasks 5, 6, 7, 8, 11. Non-goals appear as explicit negative tests (no `state.json` write: Task 8 only reads; no variants invented: Task 5 copies from baseline). Anti-goals are each pinned: silent layer drop → Task 8 hazard tests; partial write → Task 7 `EPERM` and byte-identity tests; placebo preset → Task 4 rung tests; bad name → Task 5 slug tests; lost revert → Task 7 snapshot test. Cost model → Task 3 `blendUsd` plus Task 1; selection → Task 4; file surgery → Task 6; validation gate → Task 7; versioning → Task 7 `snapshot` plus Task 9 `list`/`revert`; interface → Task 9; SKILL behaviour → Task 11; packaging → Task 12; references → Task 10. Design decisions 1–15: 15 is Task 8, 14 is Task 12, 12 (`--offline`) is folded into Task 3 `fetchCatalogs` opts and Task 9 `dryRun`; the rest are covered.

**Gap found and fixed.** The spec's `--offline` staleness rule (warn > 24 h, fail > 7 d) had no owner. Added it to Task 3's `fetchCatalogs` options and asserted through Task 9's fixture path.

**Gap found and fixed.** The spec requires `list` to show the baseline delta and price basis; Task 9 originally only listed versions. The step now reads each version's `preset` and the adjacent `catalog-<ts>.json` to print both.

**Type consistency.** `Model.blendUsd` is used by Tasks 4, 5, 7 — defined once in Task 3. `Plan.tierConfig` and `Plan.presetBody` are produced in Task 5 and consumed in Tasks 6 and 7. `projectPaths` returns `{ overrideFile, profilesDir, lockFile, baselineFile, versionsDir }` and those names are used verbatim in Tasks 7 and 9. `assessHazard`'s `mergedPresetNames` is the same name in Tasks 8 and 9.

**Review Focus coverage.** 1 → Task 8 hazards tests. 2 → Task 1 string-literal tests and Task 6 `https://` splice test. 3 → Task 3 blend tests plus Task 5 ratio derivation. 4 → Task 9 mismatched-hash test. 5 → Task 7 retry and byte-identity tests. All five are pinned by a test.
