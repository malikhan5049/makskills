<!--
fixtures/retro-analysis-fixture.md

FIXTURE — not a real retrospective record. This file is a manual verification
corpus for the record-only lesson pipeline in `retro.md` (analysis rule §5,
lesson model §6, thresholds/statuses/slots §7, file layout §11). A human or an
orchestrator reads it by hand, applies the rules, and confirms every expected
result listed here. Nothing executes this file: no script, plugin, hook or test
runner is added with it.

TWO INDEPENDENT SCENARIOS share one file so both fit in a single commit. Each
scenario is evaluated on its own: its active-slot count is counted separately.
The repeated `## Standing lessons` heading below is fixture structure, not a
malformed retrospective file. Scenario A also folds the archive-file section
`## Archived lessons` into the same file for the same reason; in a real project
that section lives in `docs/superpowers/retrospectives-archive.md`.

Only the two retro entries at the bottom of Scenario A are scanned. The other
source links on the pre-existing lessons reference earlier entries that were
already scanned and are never rescanned.

EXPECTED RESULTS

1. The two retro entries each carry the behavioural bullet
   "Ground documentation commands/ports in package.json, compose, and AGENTS facts before writing."
   They match one lesson, `ground-docs-in-repo-facts`, which ends at count 2
   with threshold 2 and becomes `ready`. Plan 3 also restates the same lesson
   in its Stop bullet, so that entry contributes two source links but exactly
   one count: 3 links, count 2 — never 3 or 4. No count increments twice.

2. The deferral is re-askable. `verify-capabilities-before-writing`
   (Scenario B) stays `deferred` with count 1 / threshold 2, remains in the
   next branch-end batch, may be approved then, and keeps counting while it
   waits.

3. The archived lesson stays archived. `keep-fixture-corpus-small`
   (count 1 / threshold 2) matches a bullet in the second retro entry (Plan 2),
   so revival gives it its old count plus that entry's one count: count 2 /
   threshold 2. All five active slots are held by `ready` lessons, and ready is
   never evicted, so it keeps `status: archived` (count updated, status not).

4. The materialized recurrence adds no count. `record-each-source-once`
   (already `materialized`, count 2) matches a bullet in the second retro entry
   (Plan 2), so it is recognised by slug and otherwise ignored: no new source
   link, no count, no slot consumed.

Active-slot check: Scenario A holds exactly 5 active lessons and the cap holds
at 5 despite the revival; Scenario B holds exactly 1 active lesson.
-->

# Retro analysis fixture

## Scenario A — all-ready cap, archived revival, materialized recurrence

> Scenario A has five active slots, all `ready`. Evaluating it independently
> starts here.

## Standing lessons

### ground-docs-in-repo-facts

- **Statement:** Ground documentation commands, ports, and paths in the repo's own package manifest, compose files, and agent facts before writing them down.
- **Count:** 2 / threshold 2
- **Status:** ready
- **Target:** `AGENTS.md` (repo root)
- **Sources:** 2026-11-29 · Plan 3 · Continue · `#a41f7c` (open); 2026-11-29 · Plan 3 · Stop · `#c72b05` (open); 2026-11-28 · Plan 2 · Continue · `#b93e18` (open)
- **Meta:** first_seen 2026-11-28 · implementation_ref — · notes two entries contribute; Plan 3 matched twice but counts once · links: 3 open, 0 materialized

### prefer-small-verifiable-commits

- **Statement:** Split work into small commits that each carry one verifiable outcome, so a failure can be bisected without reading the whole branch.
- **Count:** 3 / threshold 2
- **Status:** ready
- **Target:** `AGENTS.md` (repo root)
- **Sources:** 2026-11-24 · Plan 2 · Stop · `#5e0d92` (open); 2026-11-21 · Plan 1 · Continue · `#88cb47` (open); 2026-11-18 · Plan 1 · Stop · `#1f6aa3` (open)
- **Meta:** first_seen 2026-11-18 · implementation_ref — · notes pre-existing evidence, already scanned · links: 3 open, 0 materialized

### verify-generated-code-before-claiming-done

- **Statement:** Re-read generated or regenerated files against their source of truth before reporting the change as done.
- **Count:** 2 / threshold 2
- **Status:** ready
- **Target:** `AGENTS.md` (repo root)
- **Sources:** 2026-11-22 · Plan 1 · Continue · `#7bd210` (open); 2026-11-19 · Plan 0 · Stop · `#e4a95f` (open)
- **Meta:** first_seen 2026-11-19 · implementation_ref — · notes pre-existing evidence, already scanned · links: 2 open, 0 materialized

### name-scripts-by-their-outcome

- **Statement:** Name a command or script for the outcome it produces, not for the tool it wraps.
- **Count:** 2 / threshold 2
- **Status:** ready
- **Target:** `.opencode/commands/retro.md`
- **Sources:** 2026-11-20 · Plan 0 · Continue · `#3c8d11` (open); 2026-11-16 · Plan 0 · Stop · `#d05fbe` (open)
- **Meta:** first_seen 2026-11-16 · implementation_ref — · notes pre-existing evidence, already scanned · links: 2 open, 0 materialized

### keep-adapter-bodies-byte-identical

- **Statement:** When one ritual is published as several adapter copies, keep every body byte-identical and let only the heading line vary.
- **Count:** 3 / threshold 2
- **Status:** ready
- **Target:** `.opencode/skills/plan-retrospectives/SKILL.md`
- **Sources:** 2026-11-25 · Plan 2 · Continue · `#02fe6c` (open); 2026-11-23 · Plan 1 · Continue · `#6a7cd0` (open); 2026-11-17 · Plan 0 · Stop · `#9b3e12` (open)
- **Meta:** first_seen 2026-11-17 · implementation_ref — · notes pre-existing evidence, already scanned · links: 3 open, 0 materialized

## Materialized lessons

### record-each-source-once

- **Statement:** Record each contributing bullet as one source link and count it once per entry, so recounting a corpus cannot double count.
- **Count:** 2 / threshold 2
- **Status:** materialized
- **Target:** `AGENTS.md` (repo root) — implementation landed with the pipeline rules
- **Sources:** 2026-11-19 · Plan 0 · Continue · `#4f21ab` (materialized); 2026-11-15 · Plan 0 · Stop · `#ad70c9` (materialized)
- **Meta:** first_seen 2026-11-15 · implementation_ref PR #14 · notes evidence closed; a recurrence must be recognised, not re-mined · links: 0 open, 2 materialized

## Archived lessons

### keep-fixture-corpus-small

- **Statement:** Keep a verification fixture to the smallest corpus that still exercises every branch, and never grow it into a test suite.
- **Count:** 1 / threshold 2
- **Status:** archived
- **Target:** `AGENTS.md` (repo root)
- **Sources:** 2026-11-17 · Plan 0 · Stop · `#71e3fa` (open)
- **Meta:** first_seen 2026-11-17 · implementation_ref — · notes evicted earlier for slot pressure; Plan 2 bullet revives it, but all five slots are ready, so it stays archived and reaches count 2 · links: 1 open, 0 materialized

## 2026-11-29 · Plan 3 · all-ready-cap

**Headline:** Exercised the all-ready slot cap with an incoming archive revival.

**Went well:**
- Fixture states its expected results in one place.
- Scenarios stay readable despite sharing a file.

**Continue:**
- Ground documentation commands/ports in package.json, compose, and AGENTS facts before writing.

**Stop:**
- Re-read package.json, the compose file, and AGENTS facts before writing any command or port.
- Skipping the manual walk-through after writing fixture data.

## 2026-11-28 · Plan 2 · lesson-pipeline-fixture

**Headline:** Added the deferred and archived edge cases to the verification corpus.

**Went well:**
- Deferral kept its count while waiting for approval.

**Continue:**
- Ground documentation commands/ports in package.json, compose, and AGENTS facts before writing.

**Stop:**
- Keep the fixture corpus to the smallest set of cases that still proves each branch.
- Put each source hash on a lesson exactly once so recounting cannot double count.
- Trusting a green run without reading the changed lines.

## Scenario B — deferred lesson, re-approval, continued counting

> Scenario B is scored on its own: exactly one active lesson. Its single
> `## Standing lessons` section is fixture structure, not a second main file.

## Standing lessons

### verify-capabilities-before-writing

- **Statement:** Check that a referenced command, flag, path, or tool exists before writing instructions that depend on it.
- **Count:** 1 / threshold 2
- **Status:** deferred
- **Target:** `AGENTS.md` (repo root)
- **Sources:** 2026-11-27 · Plan 1 · Stop · `#9d2e40` (open)
- **Meta:** first_seen 2026-11-27 · implementation_ref — · notes deferred at branch end 2026-11-27; returns in the next branch-end batch and keeps counting until approved, or explicitly declined outside the batch · links: 1 open, 0 materialized
