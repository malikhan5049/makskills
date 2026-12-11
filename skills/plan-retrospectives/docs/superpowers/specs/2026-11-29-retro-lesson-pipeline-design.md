# Retrospective lesson pipeline — design

**Status:** Draft for approval
**Date:** 2026-11-29
**Canonical project:** `V:\Dev\Projects\plan-retrospectives`
**Consumer project:** `V:\Dev\Projects\myportfoliov2`
**Skill:** `plan-retrospectives`

This document applies the open retro items from the consumer project for the last
time: **continue** applying retro guidance before planning and keeping documentation
changes verified and minimal; **stop** bundling extra machinery into a docs-only
request and editing `main`/`master` directly.

## Intent and why

The current ritual injects open Continue/Stop bullets at plan start and rotates old
entries into an `## Archive` section that is explicitly "reference only". A blank-slate
session therefore never sees lessons from archived entries, and repeated lessons have
no path from "noticed again" to "permanently encoded in the agent's environment".

The goal is a system that adapts: a lesson that keeps recurring gets promoted, with
human approval, into something future sessions always load — an instruction file, a
skill/harness config, a dependency, or repo-local environment config. Once it is
implemented, its source evidence is closed so it is not re-mined forever.

## Goals

- Remove plan-start/session-start injection entirely.
- Keep exactly one end-of-work action: prepend a retro entry.
- Mine **all** unmarked evidence, including archived entries and archived lessons.
- Track lessons with explicit counts, thresholds, statuses, and targets.
- Cap active lessons at 5; evict deterministically.
- Require batched human approval at session end; never auto-implement.
- Always delegate lesson implementation to a sub-agent, with an independent reviewer.
- Materialize approved lessons into always-loaded, repo-local targets.
- Mark only the contributing bullet-links as materialized.
- Propagate the canonical ritual to every adapter and into the consumer project.

## Non-goals

- No session-start injection of any retro content.
- No automatic implementation without approval.
- No system-wide installs, user-global harness config, secrets, or real `.env` values.
- No change to the retro entry template (Headline / Went well / Continue / Stop).
- No deletion of any retro entry or lesson history.
- No new data file in the consumer project other than the explicitly approved archive file.
- No committed script, plugin, or hook to automate the ritual. It remains prose rules
  executed by the orchestrator; the committed fixture is data, not machinery.

## Constraints

- The canonical ritual is `retro.md` in the original project. `README.md` states:
  "`retro.md` is the canonical ritual. Change it there first, then propagate the
  text verbatim to every file in `adapters/` — no adapter may paraphrase, shorten,
  or extend it." Only the adapter's own top heading and `adapters/SKILL.md`'s
  frontmatter may differ.
- The original project has no build tooling, tests, or CI. Verification is content
  checklist, byte-sync diff, and a fixture.
- The consumer project forbids direct edits to `main`; one branch/worktree per task.
- Implementation of any lesson follows the same isolation rules as any other change.
- This design **deliberately overrides** the existing "never create a second data
  file" rule by introducing a dedicated archive file. The skill and the consumer
  project's `AGENTS.md` must be updated to say so.
- Byte-sync outranks harness capability differences: Cline, Copilot, Cursor, and
  Windsurf adapters inherit the sub-agent rule verbatim. Harnesses without sub-agent
  support are out of scope for executing that rule; no adapter-specific fallback text
  is added.

## Approaches considered

1. **Keep injection, add a standing-lessons block.** Rejected: the root cause is
   that archived content is "reference only"; injecting more content does not create
   a path to permanent implementation.
2. **Promote repeated lessons straight into `AGENTS.md`.** Rejected: no approval
   gate, no weighting, and high risk of instruction-file bloat with stale rules.
3. **Chosen — record-only pipeline.** Record at end; analyze unmarked evidence;
   cross a threshold; ask once; design-approve; sub-agent implement; independent
   review; materialize into an always-loaded target; close the evidence. This keeps
   the ritual simple at session start, makes escalation explicit, and gives every
   lesson a durable destination.

## Detailed design

### 1. Ritual lifecycle

- **Recording:** unchanged shape and position. At plan/session end, prepend one
  entry to the main retro file, newest first. Existing entries are never edited.
- **Analysis trigger:** immediately after each new entry is appended. Analysis is
  performed by the orchestrator, not a sub-agent.
- **Approval trigger:** at the end of the agent session, in one batched message
  listing every lesson that became `ready`. Silence, deferral, or no answer means
  no implementation; the lesson moves to `deferred`, persists in the file, and is
  included in the next session-end batch.
- **No start behavior:** the skill is invoked only when work is finishing and being
  verified. Its description/trigger text is rewritten accordingly.

### 2. Lesson model

Each standing lesson has seven core semantic fields:

| Field | Meaning |
| --- | --- |
| `statement` | One terse, behavioural, plan-agnostic sentence ("we do X when Y"). |
| `slug` | Stable identifier assigned on first sighting; reused across entries and archives. |
| `source_ids` | Hashes of the contributing bullets, one per lesson-bullet link. |
| `count` | Number of distinct retro entries that have contributed evidence. |
| `threshold` | Count at which the lesson becomes `ready`; default `2`. |
| `status` | `candidate`, `ready`, `deferred`, `materialized`, or `archived`. |
| `target` | Always-loaded destination. May be empty for `candidate`; required for `ready`. |

A small non-semantic `meta` block is permitted for bookkeeping the behaviours
require: `first_seen`, `implementation_ref`, `notes`, and per-link state on each
`source_ids` entry (`open` / `materialized`). These are not additional lesson
semantics; without them the tie-break, rejection note, implementation reference,
and per-link marking cannot be represented.

**Bullet identity:** a stable hash of `entry heading + section (Went well/Continue/Stop)
+ whitespace-normalized bullet text`. No visible IDs are added to existing entries.

**Matching:** the orchestrator compares meaning against existing lesson slugs and
statements, including archived lessons. Exact wording is not required. Every match
is recorded transparently in the lesson's source links.

**Scan rule:** each retro entry is scanned exactly once — when it is appended, or
during backfill/migration when it first enters the corpus. At that scan, all of its
unmarked bullets are matched against the current lesson set; each distinct matched
lesson receives exactly one count from that entry. Entries already scanned are never
rescanned. This makes analysis idempotent and prevents double counting. New entries
are the only source of new counts; an archived lesson revives when a newly scanned
entry matches its slug, receiving that entry's one count.

**Counting:** one count per scanned retro entry, even if the same lesson appears in
several bullets of that entry. Backfill counts each existing entry once.

**Threshold:** default `2`, proposed by the agent when the lesson is first recorded.
The user may override it in the session-end approval message; the new value persists.

**Statuses and slots:**

- `candidate`, `ready`, and `deferred` occupy the maximum of **5** active slots.
- `materialized` and `archived` are out-of-slot history.
- `candidate` → `ready` when `count >= threshold` **and** a valid target exists.
- A ready lesson with no valid target stays `candidate`.
- `ready` → `deferred` when the user does not approve; `deferred` keeps accumulating
  count and can be re-approved later.
- `deferred` is evictable; `ready` is never evicted.

**Eviction:** when a new candidate needs a slot and all 5 are occupied, evict the
lowest-count `candidate` first, then the lowest-count `deferred`; ties go to the
lesson with the earliest `meta.first_seen`. Evicted lessons become `archived` with
their count intact and move to the archive file. Backfill overflow uses the same rule.
If all 5 slots are `ready`, the incoming candidate or revived lesson is archived
immediately rather than demoting a ready lesson; the cap never exceeds 5.

**Archived lessons:** stored in the archive file but still pattern-matched against
newly scanned entries. A new matching entry revives the lesson with its old count;
if all slots are full with ready lessons, it stays archived.

**Materialization marking:** when implementation is verified, mark only the specific
lesson-bullet links that produced the lesson. A bullet that contributed to two
lessons stays analyzable for the other. Materialized lessons move to
`## Materialized lessons`; future entries that express the same materialized lesson
are recognized by slug and ignored.

### 3. File layout and retention

**Main retro file** (`docs/superpowers/retrospectives.md` in the consumer project):

1. `## Standing lessons` — max 5 active lessons, strongest/oldest first.
2. `## Materialized lessons` — completed lessons with `meta.implementation_ref`.
3. Retro entries — newest first, template unchanged. Keep the existing rotation rule:
   the **3 newest entries** stay in the main list; older entries move to the archive
   file. No `## Archive` section remains in the main file.

**New archive file** (`docs/superpowers/retrospectives-archive.md` in the consumer
project):

1. Archived retro entries, newest first.
2. `## Archived lessons` — evicted lessons with their counts.

Migration moves any existing `## Archive` entries into the archive file; nothing is
deleted. The original ritual-spec project gets **no** retro data file of its own.

### 4. Materialization targets

Allowed targets are repo-local only:

- `AGENTS.md` files (root or per-service where applicable).
- Anything under repo-local `.opencode/`: skills, agents, commands, config, plugins,
  MCP server settings.
- Repo-local environment files: `.env.example`, env templates, config keys, and
  non-secret variable names. No real secrets and no system installs.
- OpenCode environment config and MCP server `env` blocks, when repo-local.

Not allowed: user-global `~/.opencode` or `~/.config`, global npm/apt/brew installs,
system services, secret values, or changes to files outside the repo.

### 5. Implementation workflow

1. Session-end batch approval lists each ready lesson with statement, count,
   threshold, target, and source bullets. The user may approve, defer, adjust a
   threshold, or decline.
2. Approval does **not** authorize implementation. Every approved lesson, however
   trivial, gets its own separate design approval through the normal brainstorming
   and design-doc gate.
3. After design approval: `@medium` implements in its own branch/worktree; a separate
   `@medium` reviewer with fresh context verifies the patch.
4. If design is rejected or review fails: the lesson returns to `ready` with a note in
   `meta.notes`; source bullets stay unmarked.
5. If review passes: the orchestrator applies the reviewed patch onto that branch —
   "automatic" means no third approval, **not** a push or merge to `main`/`master`.
   Retro bookkeeping (status change, source-link marking, section move) travels in
   the same branch and PR as the target change. The branch is rebased onto the latest
   base before PR; merging follows normal PR flow.
6. Each lesson implementation gets its own branch and pull request in the affected
   repo. Never push directly to `main`/`master`.

### 6. Propagation into the two repos

**Original project** (`plan-retrospectives`, branch `retro-lesson-pipeline`):

- Rewrite `retro.md` with the new sections: recording, analysis, lesson model,
  approval, materialization, file layout, and implementation workflow.
- Propagate the ritual text verbatim to every adapter: `adapters/SKILL.md`,
  `adapters/AGENTS-MD-snippet.md`, `adapters/cline-rules.md`,
  `adapters/copilot-instructions.md`, `adapters/cursor-rule.mdc`,
  `adapters/windsurf-rules.md`. Only each adapter's own heading/frontmatter differs.
- Rewrite the skill `description` so it no longer claims start injection.
- Add a committed fixture under `fixtures/` for manual verification.
- Update `README.md` maintenance wording only where it conflicts with the new
  archive-file exception.

**Consumer project** (`myportfoliov2`, branch/worktree `retro-lesson-pipeline`):

- Replace `.opencode/skills/plan-retrospectives/SKILL.md` with the updated
  `adapters/SKILL.md`.
- Replace the `AGENTS.md` retro bullet that says agents read the retro file and name
  open Continue/Stop items before planning with a pointer to the new pipeline.
- Migrate `docs/superpowers/retrospectives.md` to the new section layout and create
  `docs/superpowers/retrospectives-archive.md`.
- Backfill: mine both existing entries. The following bullet→`AGENTS.md` mappings
  are proposed for approval; only then mark those links materialized. Overflow
  beyond 5 candidates uses the eviction rule.
  - Plan 2 "Went well" (worktree/branch before first write) → existing root
    `AGENTS.md` session-isolation rule.
  - Plan 1 "Stop" (never edit `main` directly) → existing root `AGENTS.md`
    "Never push directly to `main`" / branch-and-PR rule.
  - All other bullets become `candidate` lessons with count 1 and default threshold 2.
- **Migration exception:** a mapping whose rule already exists in `AGENTS.md` is
  marked materialized once the mapping is approved. It does not go through a new
  design doc, implementation, or PR, because no change is being made. The design
  approval for this document constitutes approval of the two mappings listed above.
- Open a PR for this repo as well. Never push to `main`.

### 7. Verification

- Byte-sync check: every adapter's ritual body matches `retro.md` except allowed
  heading/frontmatter differences.
- Content checklist: no start-injection instruction remains; 5-slot cap, statuses,
  thresholds, approval gate, sub-agent rule, archive-file exception, 3-entry
  retention, and materialized marking are all stated.
- Fixture check: manually apply the analysis rules to the committed sample retro file
  with two entries crossing the threshold, one deferred candidate, and one archived
  lesson reviving with its old count. Confirm no count increments twice.
- Confirm no system-install or secret-writing instruction was introduced.

## Decisions explicitly left to the builder

- Exact section wording in `retro.md` and each adapter.
- Exact branch/PR titles and descriptions.
- Exact fixture content, provided it exercises the cases above.
- Task-by-task implementation order (to be produced by `writing-plans` after approval).

## Builder-check resolutions

The builder check raised eight gaps. Because the human partner asked for no further
questions, they were resolved as design calls:

1. **Prose, not code:** no committed script/plugin/hook; the orchestrator executes
   the rules by hand, with a committed fixture for verification.
2. **Retention preserved:** 3 newest entries stay in the main file; older entries go
   to the separate archive file.
3. **Scan set:** each entry is scanned once (append or migration); only its unmarked
   bullets are matched; no rescanning of already-scanned entries.
4. **Bookkeeping fields:** a `meta` block is allowed for `first_seen`,
   `implementation_ref`, `notes`, and per-link state.
5. **All-ready cap:** incoming lessons are archived immediately; ready lessons are
   never demoted and the cap never exceeds 5.
6. **Backfill mappings:** already-implemented rules are marked materialized on
   approval, without a new implementation cycle.
7. **Adapter capability differences:** byte-sync wins; no fallback text is added to
   adapters for harnesses without sub-agents.
8. **PR mechanics:** retro bookkeeping rides with the target change in one branch/PR;
   "auto-apply" means no third approval, not a direct push or merge.

## Approval gate

Implementation — including worktree edits in either repo — must not begin until this
design document is approved.
