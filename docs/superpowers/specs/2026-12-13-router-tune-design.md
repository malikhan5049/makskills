# router-tune: design

- **Status:** Proposed (rev 2 — per-repo scope)
- **Date:** 2026-12-13
- **Subject:** an OpenCode skill that generates cost-targeted model-router presets inside a repository

## Intent

Turn a stated intent and a cost tolerance into a new, named model-router preset for **this repository**,
without touching hand-tuned presets, with a one-command route back.

The user runs OpenCode on a ~$10/month Go subscription and has hand-tuned their global preset to squeeze
maximum output out of the least quota. That tuning is static. Real needs are situational and per project:

- "the best UI/UX models, at the same cost"
- "these are worth spending 30% more on"
- "renewal is coming and I still have quota"

Each case should be one request producing one named preset that is scoped to the repository being worked
in, inspectable, and abandonable.

## Goals

1. One request produces one new preset, named from the request, written to the repository's project
   layer.
2. Every model choice is justified by the live catalog's price data and an explicit, dated quality
   ranking. The percentage is the ceiling, never a vague "go stronger".
3. Nothing the user hand-wrote is modified. Generated presets live in a delimited region; everything
   outside it is byte-identical after a write.
4. Nothing is lost. A pristine baseline of the project file is captured once; every change is versioned.
5. When the budget buys no real upgrade, say so and show the true next rungs instead of shipping a
   placebo preset.
6. Nothing is written under `~/.config/opencode/`. The skill only ever writes inside the repository.

## Non-goals

- Managing routing modes (`/budget`), `state.json`, `enforcement`, `tierCaps`, `rules`, `taskPatterns`.
- Measuring model quality. The ranking is curated, dated and editable; the skill never claims a benchmark
  it did not run.
- Automatic garbage collection of versions.
- Portability to harnesses other than the OpenCode model-router plugin.
- Editing the global override file. That remains hand-maintained.

## Anti-goals

Any of these is a failure even if the command exits zero:

- Writing a preset the plugin silently discards, so routing quietly falls back to defaults while the user
  believes a ceiling is active.
- Leaving global `activePreset` pointing at a preset that exists only in one repository (see Hazard).
- Downgrading quality while claiming an upgrade.
- Changing a byte outside the managed region.
- Emitting a preset name that is not a valid command argument.
- Losing the ability to revert.

## Verified constraints

### Router plugin (`opencode-model-router` v2.17.0)

- `model` is the only required field per tier; `costRatio` and `steps` default to `1/5/20` and
  `30/50/120`.
- Override files are only `opencode-model-router.overrides.jsonc`, in exactly two places:
  - global `~/.config/opencode/` (`overridePath()`, config.ts:667)
  - project `<dir>/.opencode/` (`localOverridePath()`, config.ts:682), found by walking upward from the
    working directory to the nearest ancestor containing `.git`/`.hg`/`.svn`, bounded at 16 levels, the
    home directory and the filesystem root (`findProjectOverride`, config.ts:773).
- Layer order, lowest to highest: bundled `tiers.json` → global override → **project override** → state
  file. Merge is **per key**: objects recurse, arrays and scalars are replaced (`deepMerge`,
  config.ts:2696). Presets merge key by key (config.ts:3434).
- `~/.config/opencode/opencode-model-router.state.json` is **global only** (`statePath()`, config.ts:811,
  takes no project directory) and is applied **last, so it wins** over both override files.
  `/preset`, `/budget`, `/router enforce` persist there; `/preset` always writes the global file
  (index.ts:277).
- `activePreset` in an override file is only a *default*; a value in the state file supersedes it.
- `activePreset` must name a preset defined in the merged config, or **that whole override layer is
  dropped** (no error).
- `TierConfig`: `model`, `readOnly`, `variant`, `effort`, `thinking`, `reasoning`, `costRatio`, `color`,
  `description`, `steps`, `prompt`, `promptStyle`, `whenToUse`, `candidates`.
- `TierCandidate`: `model`, `variant`, `costRatio` only. No `description`, `whenToUse`, `steps`.
- `/budget <normal|budget|quality|deep>` is a coarse mode, not a numeric budget.
- `/router-reload` re-reads overrides; `/router models [provider]` lists ids.
- `enforcement.escalate.costCeiling.multiple = 20` bounds *escalation cost scaling*, not a sum of tier
  ratios. Treating it as the latter is a category error.
- Go models expose `go.monthly_usage`: the monthly dollar allowance when only that model is used.
  "$1.50 of usage on a $15-limit model uses 10%", so allowance burn per dollar is `1/monthly_usage`.

### OpenCode skills (V2)

- Project skills live at `<repo>/.opencode/skills/<id>/SKILL.md`, discovered from the current directory up
  to the filesystem root, and take precedence over the global `~/.config/opencode/skills/` by ID.
- `scripts/` and `references/` sit beside `SKILL.md`; paths inside the skill resolve against that
  directory.
- Frontmatter is optional at runtime; the path determines the ID.

### Environment

- Windows; the override file is CRLF and contains hand-written comments and trailing commas.
- Node standard library only. No new dependencies.
- Catalogs are public and unauthenticated:
  - `GET https://opencode.ai/inference/go/v1/models` → the `opencode-go` provider.
  - `GET https://opencode.ai/inference/v1/models` → the `opencode` provider, free models at price 0.
  - Items carry `id`, `name`, `type`, `limit.context`, `capabilities`, `modalities`, `family`,
    `release_date`, `cost.text.input.price`, `cost.text.output.price` (USD per 1M), `go.monthly_usage`.
  - `GET https://opencode.ai/inference/go/v1/usage` needs a key; display-only, never a gate.

### Repository (`makskills`) authoring rules

Folder name equals `name`; `description` is one sentence starting "Use when"; exactly one `# ` heading
after the frontmatter; only `name` and `description` in frontmatter; generated `adapters/` committed;
README catalog row; `node scripts/build-adapters.mjs --check` must pass; supporting files may sit beside
`SKILL.md`.

## Approaches considered

**A. Additive profiles (chosen).** Hand-tuned presets are never edited. Every request creates a sibling
preset in the project layer, built from the baseline. Switching is `/preset <name>`; abandoning is
`/preset myopencode-mix`. Multiple profiles coexist per repo and across repos. Cost: the project file
grows, and activation carries the cross-repo hazard below.

**B. In-place rebalance.** Rewrite the project override's tiers directly after snapshotting. Rejected:
one shape at a time, nothing to compare against, no instant route back, and a bad write degrades routing
immediately.

**C. Thin driver over existing commands.** Use `/budget quality` and `/preset`, barely edit JSON.
Rejected: four coarse modes cannot express ±30%, and mode-versus-preset precedence is hard to predict.
Retained as discipline: the skill reports mode conflicts and never changes modes.

## Decisions

1. **Cost is USD per blended 1M tokens**, `blended = 0.25 * input + 0.75 * output`, from the API. The
   user's "$1/1M for deepseek-v4.1-flash" is the list price; the API reports the effective price
   (currently 60% off, ≈$0.39). All absolute numbers come from the API so ratios stay honest.
2. **Percent applies to the named tier only**, default `medium`. `--all-tiers` deferred.
3. **Paid candidates come from `opencode-go` first**, `opencode` credit models second. On Go, price is a
   proxy for allowance burn, not marginal money, so both are shown.
4. **Level semantics.** `pct = 0` ("goal") means best quality at or below the baseline price. A positive
   `pct` raises the ceiling and requires a strictly better rank.
5. **One curated ranking table** with a focus-weight column, not separate tables per focus.
6. **Generated preset carries all three tiers.** The named tier changes; the others are copied from the
   baseline preset verbatim so the preset is complete and cannot trip the missing-field failure.
7. **`fallback.presets` gets one new key per generated preset**, inside its own managed region.
8. **Validation is narrow, not global.** No whole-file ladder or ratio-sum checks: the existing data
   would fail them. The gate checks the generated block plus byte-identity outside it.
9. **No `manifest.jsonl`.** The version filename carries timestamp and preset name; the catalog snapshot
   carries the price basis.
10. **Never write `state.json`, never change modes.** The skill only prints commands.
11. **Plan before apply.** `apply` requires `--from-plan <hash>`.
12. **`--offline` is explicit.** Warn at cache age > 24 h, hard-fail at > 7 d.
13. **`go.monthly_usage` is display-only.**
14. **Per-repo, not global.** The skill is authored in `makskills` and installed by copying into
    `<repo>/.opencode/skills/router-tune/`. It writes only `<repo>/.opencode/…` and never
    `~/.config/opencode/`. Deviation from the repo's "tool-neutral body" guideline is deliberate and
    documented in the SKILL.md preamble, because this skill is router-specific by nature.
15. **Activation is `/preset`, with the hazard made explicit.** The user chose named presets activated by
    `/preset` over silent per-repo retuning. Every apply therefore prints the activation command *and* the
    return command, and `status` detects the cross-repo case.

## The cross-repo hazard

`/preset <name>` writes the **global** state file. While `affectedPreset` points at a repo-only preset,
any other repository finds that name undefined in its merged config and drops its whole override layer.

| Where | Global `activePreset` | Result |
| --- | --- | --- |
| repo A | `myopencode-mix` | normal |
| repo A | `mix-ui-ux-q30` (defined in A) | intended |
| repo B | `mix-ui-ux-q30` (not defined in B) | **layer dropped, silent fallback to defaults** |

Mitigations the skill implements:

- After a successful apply, print both lines together:
  `/preset mix-ui-ux-q30` and, for when you leave, `/preset myopencode-mix`.
- `status` reads the global state file, resolves `activePreset` against this repo's merged presets, and
  reports one of: `ok (global preset)`, `ok (repo preset defined here)`, or `HAZARD: name not defined in
  this repo — the override layer is being dropped; run /preset myopencode-mix`.
- `revert` refuses to remove a preset while the global state names it.
- Nothing is ever auto-activated.

## Design

### 1. Cost model

```
blend(model)   = 0.25 * cost.text.input.price + 0.75 * cost.text.output.price
ceiling        = blend(baseline) * (1 + pct / 100)
burn_per_1m    = blend(model) / go.monthly_usage * 100      // % of monthly Go allowance
```

`pct` is coerced to one decimal, clamped to `[0, 500]`. Negative values are rejected.

### 2. Selection

Pool: `type == "chat"`, tools supported, `limit.context >= baseline context`, provider prefix in
`{opencode-go, opencode}` in that order, `blend <= ceiling`, excluding the baseline and anything ranked at
or below it. Rank by the curated table, tie-break by `blend` descending, then newer `release_date`.

If the pool is empty, emit the **next three real upgrade rungs** — the cheapest models that outrank the
baseline, each with its true `pct` versus baseline — and write nothing. At +30% over
`deepseek-v4.1-flash` there is no genuine upgrade in the Go catalog; the next real step is `glm-5.3` at
≈+275%.

`references/quality-ranking.md`: one row per model id with `rank`, `family`, `notes`, focus weights for
`ui`/`backend`/`general`, and `updated`. An unknown id ranks `-1` and is reported, never silently chosen.
UI focus additionally credits models whose `modalities.input` includes `image/png`, since reading a
screenshot is a real capability advantage and it comes from the catalog rather than from guesswork.

### 3. Generated preset shape

```jsonc
"mix-ui-ux-q30": {
  "fast":   { /* copied verbatim from baseline preset */ },
  "medium": {
    "model": "opencode-go/<winner>",
    "variant": "high",              // only in the style the baseline tier already used
    "costRatio": 2.6,               // round(base_ratio * new_blend / base_blend, 1)
    "steps": 60,
    "description": "UI/UX, +30% ceiling vs deepseek-v4.1-flash; ranked above baseline.",
    "whenToUse": ["..."],
    "candidates": [                 // <= 2 cheaper alternates, ascending, all <= ceiling
      { "model": "opencode-go/<alt>", "costRatio": 1.9 }
    ]
  },
  "heavy":  { /* copied verbatim from baseline preset */ }
}
```

`variant`/`effort` are copied only in the style the baseline tier already used. Never invented.

### 4. Naming

`mix-<focus>-<band>[-n]`, `focus` a slug of the request's domain, `band` = `goal` for zero else `q<pct>`.
`^[a-z0-9-]{1,40}$`, lowercased, other characters dropped. Collisions get `-2`, `-3`. Shown in the plan
and command-safe by construction.

### 5. File surgery

Target: `<repo-root>/.opencode/opencode-model-router.overrides.jsonc`, where repo root is found by the
same upward `.git` walk the plugin uses. If the file is absent it is created containing only:

```jsonc
{
  "presets": {
    // >>> router-tune:presets (managed) >>>
    // <<< router-tune:presets <<<
  },
  "fallback": {
    "presets": {
      // >>> router-tune:fallback (managed) >>>
      // <<< router-tune:fallback <<<
    }
  }
}
```

Each region is the **first member** of its object, so every emitted entry can carry a trailing comma and
hand-written entries follow untouched. The whole region is regenerated on every write. Markers are checked
for uniqueness before splicing. Anchors are resolved by a brace-aware scanner that ignores braces and `//`
inside string literals, not by regex. `activePreset` is never written: it is only a default and the state
file beats it.

### 6. Write pipeline

1. Acquire `<repo>/.opencode/router-profiles/.router-tune.lock`; fail if held.
2. On first run, capture `baseline/opencode-model-router.overrides.jsonc` (absent file recorded as absent;
   never overwritten afterwards; exempt from every cleanup).
3. Copy the current file to `versions/<YYYYMMDD-HHmmss>-<preset>.jsonc`.
4. Render the regions, preserving detected EOL and final-newline state.
5. Write a temp file in the same directory, then rename over the target; retry `EPERM` five times with
   backoff before failing.
6. Validate (section 7). On any failure restore the pre-write copy and report; never leave a partial file.
7. Release the lock.

### 7. Validation gate

- Comment-stripped file parses as JSON (stripper is string-literal aware, so `http://` is safe).
- Each generated region parses standalone when wrapped in braces.
- The preset exists with three tiers, each with a `model`.
- Every generated model id resolves to a catalog entry under its declared provider. `-free` variants may
  be synthesized only when the catalog id does not already end in `-free`; `provider/provider/id` is a hard
  error.
- Generated tier ratio `<= base_ratio * (1 + pct/100) + 0.05`.
- Bytes outside both regions are identical to the pre-write snapshot.
- After writing, re-read and confirm the preset is present.

### 8. Versioning and recovery

```
<repo>/.opencode/
  opencode-model-router.overrides.jsonc      # tuned, project-scoped
  router-profiles/
    baseline/<original-or-absent>.jsonc
    versions/<ts>-<preset>.jsonc
    catalog-<ts>.json
    .router-tune.lock
```

`router-profiles/` is local scratch and the skill suggests adding it to the repo's `.gitignore`; the
override file itself is the artifact worth committing. `--revert [preset]` restores from that version's
pre-change snapshot (default: most recent), refuses while global state names the preset, and prints the
`/preset` command to run first. `--list` shows each version with its baseline delta and price basis.

### 9. Interface

```
node scripts/profile.mjs catalog  [--offline]
node scripts/profile.mjs plan     "<request>" [--tier medium] [--pct 30] [--focus ui] [--json]
node scripts/profile.mjs apply    --from-plan <hash>
node scripts/profile.mjs status
node scripts/profile.mjs list
node scripts/profile.mjs revert   [preset]
```

`plan` writes nothing and prints a checksum; `apply` refuses a stale or missing checksum. Human output is
a compact table (tier, model, $/1M blended, delta %, % of Go allowance) plus the activation and return
commands. `--json` is the same data for the agent.

### 10. SKILL.md behaviour

Triggers: any request to change router models, "make it cheaper", "worth +N% for UI", "renewal is coming,
use the quota", "show router profiles", "revert the router".

Enforced flow: fetch catalog → plan → show plan → apply on approval → print `/router-reload`, then
`/preset <name>`, then `/router models` to confirm, then the return command for when you leave the repo.
`status` must be run before any claim that a profile is active. Warn on `activeMode` conflicts. Refuse to
invent quality claims; refuse to write when the pool is empty and surface the rungs.

## What is left to the builder

- Upward-walk implementation for the repo root and the project override path.
- Anchor-scan details for creating `presets` and `fallback.presets` when the file is absent or partial.
- Initial ranking table contents, drawn from the fetched catalog at build time.
- Wording of `references/quality-ranking.md` and `references/catalog-api.md`.
- Fixture set for the JSONC/CRLF/marker tests.
- Whether `--prune` ever returns (deliberately dropped from v1).

## Review incorporated

- Dropped "sum of tier ratios <= 20" (category error) and whole-file monotonic checks.
- Added plan-hash gating, lockfile, `EPERM` retry, byte-diff assertion, revert guard,
  reload-before-preset ordering.
- Reduced two ranking tables to one with focus weights; dropped `manifest.jsonl` and `--prune`; deferred
  `--all-tiers`.
- Made `-free` id resolution explicit and malformed `provider/provider/id` a hard error. Note: the live
  global file already contains `"opencode/opencode/tidepool-alpha-free"` (line 34), a pre-existing drift
  the validator will flag; fixing it is a separate, explicit action.
- Rev 2: per-repo scope, project-layer target, global-state hazard analysis and guard.
