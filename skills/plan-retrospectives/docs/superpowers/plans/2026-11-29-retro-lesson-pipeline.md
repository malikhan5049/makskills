# Retrospective Lesson Pipeline Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the plan-start retro injection with a record-only analyze → approve → materialize pipeline, propagate it to every adapter, and migrate the consumer project's retro data.

**Architecture:** Prose-only ritual changes in the canonical `retro.md`, byte-synced into six adapters and the consumer's installed skill. The consumer's retro file gains standing/materialized lesson sections and a separate archive file; no script or hook is added. Lesson implementations remain a separate future workflow governed by the new ritual.

**Tech Stack:** Plain Markdown, git, PowerShell content checks, `git diff --no-index`, `gh` for PRs. No build tooling, package manager, or test framework.

**Spec:** `C:\Users\user\.local\share\opencode\worktree\plan-retrospectives\docs\superpowers\specs\2026-11-29-retro-lesson-pipeline-design.md`

## Global Constraints

- Canonical ritual file is `retro.md`; change it first, then propagate verbatim to every file in `adapters/`.
- Only allowed adapter differences are each adapter's own heading line and `adapters/SKILL.md`'s frontmatter (name and description).
- No committed script, plugin, or hook implements the ritual; orchestrators follow prose rules.
- No plan-start or session-start injection of retro content; skill triggers only at work end.
- Active lesson cap is exactly **5** (`candidate`, `ready`, `deferred`); `ready` is never evicted.
- Default lesson threshold is **2**; user may override at session-end approval.
- Each retro entry is scanned exactly once; one count per entry; archived entries count.
- Keep the **3 newest** retro entries in the main file; older entries move to the archive file. Never delete entries.
- Main retro file order: `## Standing lessons`, `## Materialized lessons`, entries; no `## Archive` section.
- Archive file path in the consumer repo: `docs/superpowers/retrospectives-archive.md`; structure: entries then `## Archived lessons`.
- Materialization targets are repo-local only: `AGENTS.md`, repo-local `.opencode/`, repo-local env files/config, MCP env blocks. No system installs, user-global config, secrets, or real `.env` values.
- Approved lesson implementations use `@medium` implementer + separate `@medium` reviewer in their own branch/worktree/PR. This plan does not implement any lesson.
- Never push directly to `main` (consumer) or `master` (original). Use branch `retro-lesson-pipeline` in both repos.

## Review Focus

- **Stale injection wording:** any "injects past lessons before planning" or "apply each open Continue/Stop item" text surviving in canonical body, adapters, installed skill, or consumer `AGENTS.md` → Task 1 check, Task 2 check, Task 5 check.
- **Adapter drift:** a byte difference after the canonical body line `Every team of one learns…` in any adapter → Task 2 byte-sync check.
- **Backfill double-counting:** an existing entry scanned twice, or a materialized bullet re-mined → Task 6 fixture check on the two mapped bullets.
- **All-ready eviction:** a sixth active lesson appearing when all 5 slots are `ready` → Task 3 fixture check.
- **Retention mismatch:** more than 3 entries left in the main retro file or a missing `## Archive`-to-archive-file migration → Task 6 content check.

---

### Task 1: Rewrite the canonical ritual

**Files:**
- Modify: `retro.md`

**Interfaces:**
- Consumes: current ritual body from `Every team of one learns…` onward.
- Produces: new canonical body consumed by Task 2; must contain sections for recording, analysis, lesson model, approval, materialization, file layout, and implementation workflow.

- [ ] **Step 1: Run the failing content check**

Run from the original repo worktree root:

```powershell
Select-String -Path 'retro.md' -Pattern 'Standing lessons','session-end','sub-agent','archive file','3 newest' -SimpleMatch
```

Expected: no matches (the new sections do not exist yet).

- [ ] **Step 2: Rewrite `retro.md`**

Replace the body after the heading with prose implementing the spec. Required content:

- Recording only at plan/session end; no plan-start injection; skill invoked only at work end.
- Analysis after each appended entry by the orchestrator; each entry scanned once; unmarked bullets matched by meaning; one count per entry.
- Lesson core fields: `statement`, `slug`, `source_ids`, `count`, `threshold`, `status`, `target`; plus non-semantic `meta` for `first_seen`, `implementation_ref`, `notes`, per-link state.
- Default threshold 2; override at session-end approval; ready also requires a valid target.
- Statuses `candidate`, `ready`, `deferred`, `materialized`, `archived`; 5 active slots; eviction lowest-count candidate, then deferred, tie by earliest `meta.first_seen`; if all slots are ready, incoming lesson is archived; ready never evicted.
- Archived lessons still matched; revival keeps old count; if full with ready lessons, stays archived.
- Batched session-end approval; silence or deferral means `deferred`, persists, re-asked next session.
- Every approved lesson gets separate design approval; `@medium` implementer + separate `@medium` reviewer; on failure return to `ready` with note; on pass apply patch without third approval and mark contributing bullet-links only.
- Main file sections `## Standing lessons`, `## Materialized lessons`, entries; keep 3 newest entries; older entries and archived lessons go to `docs/superpowers/retrospectives-archive.md`.
- Repo-local target whitelist; no system installs, user-global config, secrets, or real `.env` values.
- Byte-sync outranks adapter capability differences; no fallback text for harnesses without sub-agents.

Keep the existing H1 `# Plan retrospectives — the canonical ritual`.

- [ ] **Step 3: Run the passing content check**

Run the same `Select-String` command as Step 1.

Expected: all five patterns match.

- [ ] **Step 4: Confirm no injection wording remains**

```powershell
Select-String -Path 'retro.md' -Pattern 'injects','apply each open','before planning' -SimpleMatch
```

Expected: no matches.

- [ ] **Step 5: Commit**

```powershell
git add retro.md
git commit -m "docs: replace retro injection with lesson pipeline"
```

---

### Task 2: Propagate the canonical body to all adapters

**Files:**
- Modify: `adapters/SKILL.md`
- Modify: `adapters/AGENTS-MD-snippet.md`
- Modify: `adapters/cline-rules.md`
- Modify: `adapters/copilot-instructions.md`
- Modify: `adapters/cursor-rule.mdc`
- Modify: `adapters/windsurf-rules.md`

**Interfaces:**
- Consumes: canonical body from Task 1.
- Produces: byte-synced adapter bodies copied by Task 5.

- [ ] **Step 1: Run the failing adapter check**

```powershell
Select-String -Path 'adapters\SKILL.md','adapters\AGENTS-MD-snippet.md','adapters\cline-rules.md','adapters\copilot-instructions.md','adapters\cursor-rule.mdc','adapters\windsurf-rules.md' -Pattern 'Standing lessons','session-end','archive file' -SimpleMatch
```

Expected: no matches in any adapter body.

- [ ] **Step 2: Replace each adapter body verbatim**

For every adapter, keep its existing heading line/frontmatter exactly as-is and replace everything from `Every team of one learns…` onward with the canonical body from `retro.md`.

Allowed differences only:

- `adapters/SKILL.md`: its YAML frontmatter (`name`, `description`) and its `# Plan retrospectives` heading.
- `adapters/AGENTS-MD-snippet.md`: its `## Plan retrospectives (opt-in ritual)` heading.
- Other adapters: their own existing top heading line.

In `adapters/SKILL.md` frontmatter, rewrite `description` so it no longer says the skill injects past lessons before planning. It must say the skill records a retrospective at work end, analyzes unmarked evidence into lessons, requests batched approval, and implements materialized lessons via sub-agents. Keep `name: plan-retrospectives`.

- [ ] **Step 3: Run the passing adapter check**

Run the Step 1 `Select-String` command again.

Expected: all three patterns match in all six adapters.

- [ ] **Step 4: Verify byte-sync against canonical**

```powershell
git diff --no-index --unified=2 retro.md adapters/SKILL.md
git diff --no-index --unified=2 retro.md adapters/AGENTS-MD-snippet.md
git diff --no-index --unified=2 retro.md adapters/cline-rules.md
git diff --no-index --unified=2 retro.md adapters/copilot-instructions.md
git diff --no-index --unified=2 retro.md adapters/cursor-rule.mdc
git diff --no-index --unified=2 retro.md adapters/windsurf-rules.md
```

Expected: each diff contains only a leading heading/frontmatter hunk; no differences after `Every team of one learns…`.

- [ ] **Step 5: Commit**

```powershell
git add adapters
git commit -m "docs: sync lesson pipeline to all adapters"
```

---

### Task 3: Add the verification fixture and check the edge cases

**Files:**
- Create: `fixtures/retro-analysis-fixture.md`

**Interfaces:**
- Consumes: lesson rules from Task 1.
- Produces: fixture data used by Task 3 verification and by final review.

- [ ] **Step 1: Confirm the fixture is missing**

```powershell
Test-Path 'fixtures\retro-analysis-fixture.md'
```

Expected: `False`.

- [ ] **Step 2: Create the fixture**

Create `fixtures/retro-analysis-fixture.md` containing:

- Two retro entries with headings following `## YYYY-MM-DD · Plan <n> · <slug>` and the standard Went well / Continue / Stop sections. Both entries contain the same behavioural bullet `Ground documentation commands/ports in package.json, compose, and AGENTS facts before writing.` so the lesson reaches its default threshold 2.
- One `## Standing lessons` entry with `status: deferred`, `count: 1`, `threshold: 2`, and a valid target, to prove deferral can be re-approved and keeps counting.
- Five active lessons, all with `status: ready`, plus one `## Archived lessons` entry with `count: 1`, `threshold: 2`, and a slug matching a bullet in the second retro entry. This exercises the all-ready cap and revival-with-old-count branch.
- One materialized lesson in `## Materialized lessons` whose slug also appears in the second retro entry, to prove materialized recurrence is ignored.
- A comment line at the top stating the expected result: the two matching bullets create one ready lesson with count 2; the deferred lesson is re-askable; the archived lesson stays archived because all 5 slots are ready; the materialized recurrence adds no count.

Do not add a script or test runner.

- [ ] **Step 3: Manually apply the Task 1 rules to the fixture**

Read the fixture and confirm each expected result in its top comment. Expected: all hold; no count increments twice.

- [ ] **Step 4: Commit**

```powershell
git add fixtures/retro-analysis-fixture.md
git commit -m "test: add retro lesson pipeline fixture"
```

---

### Task 4: Update README maintenance wording

**Files:**
- Modify: `README.md`

**Interfaces:**
- Consumes: archive-file exception from Task 1.

- [ ] **Step 1: Find the conflicting wording**

```powershell
Select-String -Path 'README.md' -Pattern 'canonical ritual','one data file','Archive' -SimpleMatch
```

Expected: existing one-data-file wording is present; no archive-file exception.

- [ ] **Step 2: Update the maintenance rule**

Keep "`retro.md` is the canonical ritual. Change it there first, then propagate the text verbatim to every file in `adapters/`…" unchanged. Add one sentence stating that consuming projects use a separate `docs/superpowers/retrospectives-archive.md` for older entries and archived lessons, which is the sole exception to the one-data-file convention.

- [ ] **Step 3: Verify**

Run Step 1 again. Expected: the archive-file exception is present and the canonical/adapters sentence remains.

- [ ] **Step 4: Commit**

```powershell
git add README.md
git commit -m "docs: document retro archive exception"
```

---

### Task 5: Install the updated skill and replace the consumer's AGENTS.md instruction

**Files:**
- Modify: `.opencode/skills/plan-retrospectives/SKILL.md` in the consumer worktree
- Modify: `AGENTS.md` in the consumer worktree

**Interfaces:**
- Consumes: `adapters/SKILL.md` from Task 2.

All steps in this task run from the consumer worktree: `C:\Users\user\.local\share\opencode\worktree\289b78\retro-lesson-pipeline`.

- [ ] **Step 1: Run the failing consumer skill check**

```powershell
Select-String -Path '.opencode\skills\plan-retrospectives\SKILL.md' -Pattern 'injects past lessons before planning','Standing lessons','session-end' -SimpleMatch
```

Expected: old injection phrase matches; new phrases do not.

- [ ] **Step 2: Install the skill**

Copy `adapters/SKILL.md` from the original repo worktree over `.opencode/skills/plan-retrospectives/SKILL.md` in the consumer worktree, byte-for-byte.

- [ ] **Step 3: Replace the AGENTS.md retro bullet**

Find the bullet beginning "The retrospective record for this repo is…" and replace it with a bullet that says:

- the retro record is `docs/superpowers/retrospectives.md` with `## Standing lessons`, `## Materialized lessons`, and newest-first entries;
- archived entries and lessons live in `docs/superpowers/retrospectives-archive.md`;
- agents follow the installed `plan-retrospectives` skill at work end to analyze, request approval, and materialize lessons;
- no retro content is injected at session start.

Keep the surrounding "Where rules live" section intact. Do not create per-app copies.

- [ ] **Step 4: Run the passing consumer checks**

```powershell
Select-String -Path '.opencode\skills\plan-retrospectives\SKILL.md' -Pattern 'injects past lessons before planning' -SimpleMatch
Select-String -Path '.opencode\skills\plan-retrospectives\SKILL.md' -Pattern 'Standing lessons','session-end','sub-agent' -SimpleMatch
Select-String -Path 'AGENTS.md' -Pattern 'inject','Standing lessons','retrospectives-archive.md' -SimpleMatch
```

Expected: first command finds nothing; second and third find the new wording.

- [ ] **Step 5: Commit in the consumer repo**

```powershell
git add .opencode/skills/plan-retrospectives/SKILL.md AGENTS.md
git commit -m "docs: install retro lesson pipeline skill"
```

---

### Task 6: Migrate consumer retro data and backfill lessons

**Files:**
- Modify: `docs/superpowers/retrospectives.md` in the consumer worktree
- Create: `docs/superpowers/retrospectives-archive.md` in the consumer worktree

**Interfaces:**
- Consumes: new file layout and backfill mappings from the spec.
- Produces: migrated retro data used by every future session.

All steps run from the consumer worktree.

- [ ] **Step 1: Run the failing migration check**

```powershell
Select-String -Path 'docs\superpowers\retrospectives.md' -Pattern 'Standing lessons','Materialized lessons' -SimpleMatch
Test-Path 'docs\superpowers\retrospectives-archive.md'
```

Expected: no matches for the two section headings; `False` for the archive file.

- [ ] **Step 2: Rewrite the main retro file layout**

Keep both existing entries byte-for-byte. Insert `## Standing lessons` and `## Materialized lessons` above them, in that order. Remove any `## Archive` section if present. Do not add or edit bullets inside existing entries.

- [ ] **Step 3: Create the archive file**

Create `docs/superpowers/retrospectives-archive.md` with:

```markdown
# Retrospectives archive

## Archived retro entries

<!-- Older entries moved here from the main retro file, newest first. -->

## Archived lessons

<!-- Evicted lessons with their counts and first-seen dates. -->
```

If the main file had an `## Archive` section, move those entries under `## Archived retro entries`; never delete them.

- [ ] **Step 4: Backfill the two existing entries**

Scan each existing entry once. Apply the spec-approved mappings:

- Plan 2 "Went well" (worktree/branch before first write) → mark source link materialized, mapped to existing root `AGENTS.md` session-isolation rule.
- Plan 1 "Stop" (never edit `main` directly) → mark source link materialized, mapped to existing root `AGENTS.md` branch/PR rule.
- Every other bullet → `candidate` lesson, count 1, threshold 2, slug derived from meaning, `source_ids` derived from `entry heading + section + trimmed text`.

Do not materialize any other bullet and do not create implementation work.

- [ ] **Step 5: Verify migration**

```powershell
Select-String -Path 'docs\superpowers\retrospectives.md' -Pattern 'Standing lessons','Materialized lessons','## Archive' -SimpleMatch
Test-Path 'docs\superpowers\retrospectives-archive.md'
Get-Content 'docs\superpowers\retrospectives.md' | Select-String -Pattern '^## \d{4}-\d{2}-\d{2} ·' | Measure-Object | Select-Object -ExpandProperty Count
```

Expected: Standing and Materialized headings found; `## Archive` not found; archive file exists; entry count is 2 (within the 3-newest cap).

- [ ] **Step 6: Confirm mapped bullets were not re-mined**

Re-run the backfill scan once on the same file and confirm no count increments. Expected: counts unchanged; the two materialized links are skipped.

- [ ] **Step 7: Commit**

```powershell
git add docs/superpowers/retrospectives.md docs/superpowers/retrospectives-archive.md
git commit -m "docs: migrate retro data to lesson pipeline"
```

---

### Task 7: Final cross-repo verification and pull requests

**Files:** none (verification and PR mechanics only)

**Interfaces:**
- Consumes: all committed tasks above.

- [ ] **Step 1: Verify canonical-to-adapter byte-sync once more**

From the original repo worktree:

```powershell
git diff --no-index --unified=2 retro.md adapters/SKILL.md
git diff --no-index --unified=2 retro.md adapters/AGENTS-MD-snippet.md
git diff --no-index --unified=2 retro.md adapters/cline-rules.md
git diff --no-index --unified=2 retro.md adapters/copilot-instructions.md
git diff --no-index --unified=2 retro.md adapters/cursor-rule.mdc
git diff --no-index --unified=2 retro.md adapters/windsurf-rules.md
```

Expected: only allowed heading/frontmatter hunks.

- [ ] **Step 2: Verify installed skill matches the adapter**

```powershell
git diff --no-index --unified=2 'C:\Users\user\.local\share\opencode\worktree\plan-retrospectives\adapters\SKILL.md' '.opencode\skills\plan-retrospectives\SKILL.md'
```

Expected: no output.

- [ ] **Step 3: Verify no injection wording survives**

```powershell
Select-String -Path 'C:\Users\user\.local\share\opencode\worktree\plan-retrospectives\retro.md','C:\Users\user\.local\share\opencode\worktree\plan-retrospectives\adapters\SKILL.md','.opencode\skills\plan-retrospectives\SKILL.md','AGENTS.md' -Pattern 'injects past lessons before planning','applies each open Continue/Stop','before planning' -SimpleMatch
```

Expected: no matches.

- [ ] **Step 4: Verify clean worktrees before publishing**

```powershell
git -C 'C:\Users\user\.local\share\opencode\worktree\plan-retrospectives' status --short
git -C 'C:\Users\user\.local\share\opencode\worktree\289b78\retro-lesson-pipeline' status --short
```

Expected: no output from either command.

- [ ] **Step 5: Push feature branches and open PRs**

```powershell
git -C 'C:\Users\user\.local\share\opencode\worktree\plan-retrospectives' push -u origin retro-lesson-pipeline
git -C 'C:\Users\user\.local\share\opencode\worktree\289b78\retro-lesson-pipeline' push -u origin retro-lesson-pipeline
gh -C 'C:\Users\user\.local\share\opencode\worktree\plan-retrospectives' pr create --head retro-lesson-pipeline --title "Replace retro injection with lesson pipeline" --body "Implements the design in docs/superpowers/specs/2026-11-29-retro-lesson-pipeline-design.md."
gh -C 'C:\Users\user\.local\share\opencode\worktree\289b78\retro-lesson-pipeline' pr create --head retro-lesson-pipeline --title "Install retro lesson pipeline" --body "Installs the updated plan-retrospectives skill and migrates retro data per the canonical design."
```

Expected: two PRs created; no push to `main` or `master`.

- [ ] **Step 6: Record the retrospective**

After the PRs are created and verified, append one terse entry to `docs/superpowers/retrospectives.md` under the new pipeline, per the installed skill, then commit and push that branch update.

Expected: one new entry with Headline, Went well, Continue, Stop; no second data file created.
