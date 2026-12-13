---
name: router-tune
description: Use when tuning, comparing or reverting the current repository's OpenCode model-router preset by cost and quality.
---

# Router Tune

Generate a cost-targeted model-router preset for the repository you are working in, switch to it, and
switch back. Nothing global is written.

This skill is OpenCode-specific on purpose: it reads OpenCode's model catalogs and writes the
model-router plugin's project override file.

## When to use

- "make the router cheaper" or "squeeze more quality out of the same cost"
- "I want the best UI/UX models", "worth +N% for this repo"
- "renewal is close and I still have quota"
- "show me the profiles I made" or "revert the router"

Do not use it to change `rules`, `taskPatterns`, `tierCaps`, enforcement, or routing modes.

## The cost rule

Every choice is priced, not guessed.

- A model's cost is `blend = 0.25 * input + 0.75 * output` USD per 1M tokens, from the live catalog.
- The baseline is the current model of the named tier in the active preset.
- The ceiling is `blend(baseline) * (1 + pct / 100)`; `pct` is clamped to `0..500`.
- A candidate must be cheaper than or equal to the ceiling **and** rank strictly above the baseline.
  When nothing qualifies, no preset is written and the next real upgrades are shown with their true
  percentage. Never present a placeholder as an upgrade.
- `pct 0` means "best model at or below today's price".

On a Go subscription the price is a proxy for quota burn, so the plan shows both the blended price and
the percentage of the monthly allowance it consumes.

## How to run it

From the repository root, using the skill's own scripts:

```
node .opencode/skills/router-tune/scripts/profile.mjs catalog
node .opencode/skills/router-tune/scripts/profile.mjs plan "ui worth +30%" --tier medium --json
node .opencode/skills/router-tune/scripts/profile.mjs apply --from-plan <hash>
node .opencode/skills/router-tune/scripts/profile.mjs status
node .opencode/skills/router-tune/scripts/profile.mjs list
node .opencode/skills/router-tune/scripts/profile.mjs revert [preset]
```

`plan` writes a pending plan and prints a hash; it never edits the override file. Show the plan to the
user, then `apply` with exactly that hash. `apply` refuses a stale plan or a catalog that moved since
the plan was made.

The preset is named from the request: `mix-<focus>-<band>`, for example `mix-ui-q30` or
`mix-backend-goal`.

## Activation and the cross-repo hazard

`apply` writes `<repo>/.opencode/opencode-model-router.overrides.jsonc`. Activate it with the printed
commands, in this order:

1. `/router-reload`
2. `/preset <name>`
3. `/router models` to confirm

`/preset` writes the **global** state file, so a repo-only preset stays selected in every other
repository, where it does not exist. The plugin then drops that repository's entire override layer with
no error, and routing silently falls back to defaults. Always give the user both commands:

```
/preset mix-ui-q30        # while working here
/preset myopencode-mix    # when you leave this repo
```

Run `status` before claiming a profile is active. It reports `ok`, `warn` (a `budget` or `quality` mode
is overriding the preset), or `hazard` (the global `activePreset` is not defined here).

## What it will never do

- Write anything under `~/.config/opencode/`, including the state file.
- Change `activePreset`, routing modes, enforcement, `tierCaps`, `rules` or `taskPatterns`.
- Touch hand-written text outside its two managed regions; a write that would is rejected and rolled
  back.
- Invent a `variant` or `effort` value; it copies the style the baseline tier already used.
- Select a model that trains on your request data, or one whose training status the catalog does not
  publish.
- Pick a model that is absent from the catalog, lacks tool support, or has a smaller context window
  than the baseline.

## Reverting

`revert` restores the captured baseline override file, and refuses while the global state names the
preset being removed. Every change is also kept under `.opencode/router-profiles/versions/`; list them
with `list`.

Add `.opencode/router-profiles/` to the repository's `.gitignore`. The override file itself is the
artifact worth committing.
