# Per-branch Retrospective Flow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the retrospective ritual from "session end" to "branch end, immediately before the PR", so one branch records exactly one entry derived from all of its commits, and that entry ships inside the branch's own pull request.

**Architecture:** Prose-only edits in two repositories. `retro.md` stays the canonical body (per `README.md` `## Maintenance rule`); the six adapters and the adopting repo's installed skill are regenerated from it, so only each file's heading line and frontmatter may differ. The installed copy's richer structure (scan markers, `source_id` definition, Determinism, Blocked promotion, Concurrent sessions, Self-check) is adopted first, then the flow change is applied once to the canonical body and propagated.

**Tech Stack:** Plain Markdown, git, PowerShell content checks (`Select-String`, SHA-256 body hashes), Prettier for the adopting repo's markdown, `gh` for the PR. No build, no test framework, no script.

**Spec:** `V:\Dev\Projects\plan-retrospectives\docs\superpowers\specs\2026-12-11-per-branch-retro-flow-design.md`

## Global Constraints

- `$A = V:\Dev\Projects\plan-retrospectives` (no remote, no build, no tests). `$B = V:\Dev\Projects\myportfoliov2.worktrees\fix\docker-compose-runtime`.
- **A:** create branch `feat/per-branch-retro-flow` off `master` in Task 1; integrate at the end with `git switch master` + `git merge --ff-only feat/per-branch-retro-flow` (no PR possible — no remote).
- **B:** stay on the existing `fix/docker-compose-runtime`. Never push to `main`. One PR for this work.
- **Never stage, commit or revert B's unrelated work:** modified `gateway/src/main/webapp/app/modules/landing/app-card.density.spec.ts` and `app-card.scss`; untracked `docs/superpowers/plans/2026-12-10-landing-density-redesign.md`, `docs/superpowers/specs/2026-12-10-landing-density-redesign-design.md`, `2026-12-10-landing-redesign-mockup.html`, `2026-12-10-landing-redesign-options.html`, and the four `2026-12-10-mockup-*.png`.
- **Canonical body:** `retro.md` (maintenance rule: change it first, propagate verbatim). `adapters/SKILL.md` and every adapter carry the body byte-identically; only each file's own heading line and frontmatter differ. Body hash equality is the enforcement mechanism below.
- **No schema change:** entry shape, `source_id`, scan markers, lesson counts, thresholds, slots, archive mechanics stay as written. Approved lessons are queued, not implemented, in the current PR.
- **Renumber map** (Task 4, apply highest-first): 12→13 Portability, 11→12 Self-check, 10→11 File layout, 9→10 Materialization, 8→9 Implementation, 7→8 Approval, 6→7 Thresholds, 5→6 Lesson model, 4→5 Analysis; new 4 = Branch-end sequence.
- **PowerShell helpers** (dot-source once per shell session; always UTF-8, line endings preserved):

```powershell
$A = 'V:\Dev\Projects\plan-retrospectives'
$B = 'V:\Dev\Projects\myportfoliov2.worktrees\fix\docker-compose-runtime'
function Lines([string]$p) { Get-Content $p -Encoding utf8 }
function WriteText([string]$p, [string[]]$l) {
  $raw = [IO.File]::ReadAllText($p)
  $nl = if ($raw.Contains("`r`n")) { "`r`n" } else { "`n" }
  [IO.File]::WriteAllText($p, (($l -join $nl) + $nl), [Text.UTF8Encoding]::new($false))
}
function BodyHash([string]$p, [int]$skip) {
  $t = ((Lines $p | Select-Object -Skip $skip) -join "`n")
  [BitConverter]::ToString([Security.Cryptography.SHA256]::Create().ComputeHash(
    [Text.Encoding]::UTF8.GetBytes($t)))
}
```

## Copy reconciliation (Task 1 records this; Tasks 2–5 apply it)

Read in full before writing: A's `adapters/SKILL.md` (274 lines), B's `.opencode/skills/plan-retrospectives/SKILL.md` (333 lines). Verdict: **canonicalise on B's richer body**, keep A's Portability wording.

| #   | B's installed copy                                                                                                                            | A's body                                                                                    | Verdict                                                            |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| 1   | `name` + `description` frontmatter ("… at session end")                                                                                       | none                                                                                        | keep frontmatter; description re-worded (Task 6/8)                 |
| 2   | Condensed intro paragraph naming the three phases                                                                                             | Longer intro ("When a piece of work finishes … works with or without a planning framework") | keep B's, swap "finished work" → "a branch's verified work"        |
| 3   | `## Session-end checklist` (whole section)                                                                                                    | absent                                                                                      | keep, rename `## Branch-end checklist`                             |
| 4   | §1 extra sentence: read-only/aborted sessions record nothing                                                                                  | absent                                                                                      | keep, reframed per branch                                          |
| 5   | §2 "and the `source_id` normalization comment (§4)"                                                                                           | only "`# Retrospectives` heading"                                                           | keep B                                                             |
| 6   | §3 "third section of the main file (§10)" + "in-place update removes that entry's scan marker (§4)"                                           | absent                                                                                      | keep B                                                             |
| 7   | §4 scan marker, Determinism, `source_id` definition, scan-marker hash, Existing entries                                                       | compressed to one line ("stable hash of …")                                                 | keep B in full                                                     |
| 8   | §5 "though `first_seen` also breaks ordering ties"                                                                                            | absent                                                                                      | keep B                                                             |
| 9   | §6 threshold guidance, **Blocked promotion**, revival keeps "old count plus that entry's one count"                                           | absent                                                                                      | keep B                                                             |
| 10  | §7 lists past-threshold candidates and non-default thresholds, plus the `superpowers:brainstorming` → `writing-plans` REQUIRED SUB-SKILL line | narrower list                                                                               | keep B, minus `decline` (Task 5)                                   |
| 11  | §8 five items (bookkeeping folded into item 5)                                                                                                | six items (separate branch/PR per lesson)                                                   | keep B; add the queue-drain item (Task 5)                          |
| 12  | §9 wording ("OpenCode environment config and MCP server `env` blocks")                                                                        | near-identical                                                                              | keep B                                                             |
| 13  | §10 "Create it when the first entry or lesson moves there" + **Concurrent sessions**                                                          | absent                                                                                      | keep B                                                             |
| 14  | §11 Self-check                                                                                                                                | absent                                                                                      | keep B, becomes §12                                                |
| 15  | §12 Portability: "This file is the repo-local source of truth"                                                                                | "This ritual is one text … out of scope for executing §8"                                   | **take A's wording** (a published copy is not the source of truth) |

B's copy contains no repo-specific path, product name or local rule — nothing is silently dropped. Task 1 pins that with a grep.

## Review Focus

- **Multi-session branch:** a branch whose work spans three sessions must yield one entry citing every commit, not just the last session — Task 3 §3 text plus Task 11's `merge-base..HEAD` assertion.
- **Skill opens the PR:** `finishing-a-development-branch` must run the ritual before `gh pr create`, not after — Task 3's second trigger bullet, asserted by the Task 11 grep for that skill name.
- **Stray untracked files:** a mockup PNG in the tree must never enter the entry commit — Task 4's "stop and ask" sentence, asserted by Task 10's `git show --stat` check.
- **Decline creeping back:** the branch-end batch must offer only approve / defer / adjust threshold — Task 5's removed bullet, asserted by the Task 11 grep for the old sentence.
- **Stale cross-references after renumber:** `§4` inside §2/§3, `§9` inside §7, `§10` inside the self-check, `§8` inside Portability, and the fixture header — Task 4's map plus Task 11's section-order read.

---

### Task 1: Copy reconciliation record

**Files:**

- Create: `docs/superpowers/specs/2026-12-11-copy-reconciliation.md`
- Branch: `feat/per-branch-retro-flow` off `master`

**Interfaces:**

- Consumes: nothing.
- Produces: the written verdict Tasks 2–5 execute against. No wording decided here is re-opened later.

- [ ] **Step 1: Create the working branch**

```powershell
git -C $A status --short --branch
git -C $A switch -c feat/per-branch-retro-flow
```

Expected: status shows `## master` with no file lines, then `Switched to a new branch 'feat/per-branch-retro-flow'`.

- [ ] **Step 2: Confirm B's copy carries no repo-specific content**

```powershell
Select-String -Path "$B\.opencode\skills\plan-retrospectives\SKILL.md" -Pattern 'myportfolio|jhipster|gateway|blog|store|orders|payments'
```

Expected: no output.

- [ ] **Step 3: Write the reconciliation doc**

Create `docs/superpowers/specs/2026-12-11-copy-reconciliation.md` containing: the two source paths with line counts, the table from `## Copy reconciliation` above (all 15 rows, verbatim), one sentence naming the canonical body file (`retro.md`, per `README.md` `## Maintenance rule`), and the Step 2 grep result as evidence that B's copy is not repo-specific.

- [ ] **Step 4: Verify the doc**

```powershell
(Select-String -Path "$A\docs\superpowers\specs\2026-12-11-copy-reconciliation.md" -Pattern '^\| \d+ \|').Count
```

Expected: `15`.

- [ ] **Step 5: Commit**

```powershell
git -C $A add docs/superpowers/specs/2026-12-11-copy-reconciliation.md
git -C $A commit -m "docs: record canonical-body reconciliation for per-branch retro flow"
```

---

### Task 2: Adopt the reconciled body into `retro.md`

**Files:**

- Modify: `retro.md:1-269` (whole body; heading line kept)
- Source of the new body: B's `.opencode/skills/plan-retrospectives/SKILL.md:7-333`

**Interfaces:**

- Consumes: the verdict from Task 1.
- Produces: `retro.md` whose body equals B's installed body, but still with the old "session end" flow wording. Tasks 3–5 change that wording; Task 6 propagates it.
- Contract: from here on, `BodyHash` of `retro.md` skipping 1 line is the canonical hash. Every other copy must match it after skipping its own heading line.

- [ ] **Step 1: Replace the body**

```powershell
$body = @('# Plan retrospectives — the canonical ritual') + (Lines "$B\.opencode\skills\plan-retrospectives\SKILL.md" | Select-Object -Skip 6)
WriteText "$A\retro.md" $body
```

`-Skip 6` drops the four frontmatter lines, the blank line and B's heading line; the kept blank line after the heading is what `retro.md` already has.

- [ ] **Step 2: Verify the bodies match**

```powershell
BodyHash "$A\retro.md" 1
BodyHash "$B\.opencode\skills\plan-retrospectives\SKILL.md" 6
```

Expected: two identical hash strings.

- [ ] **Step 3: Verify the file gained nothing but structure**

```powershell
git -C $A diff --stat retro.md
git -C $A diff retro.md | Select-String -Pattern '^\+(## |\*\*Determinism|\*\*`source_id`)'
```

Expected: a non-empty diff in which every added hunk is one of B's structural sections (checklist, scan marker, Determinism, `source_id` definition, Blocked promotion, Concurrent sessions, Self-check) and every removed hunk is A's compressed equivalent.

- [ ] **Step 4: Commit**

```powershell
git -C $A add retro.md
git -C $A commit -m "docs: adopt reconciled ritual body in retro.md"
```

---

### Task 3: Trigger and recording (`retro.md` §1, §3, intro, checklist)

**Files:**

- Modify: `retro.md` — intro line "This ritual turns finished work into durable lessons:", `## Session-end checklist` block, `## 1. When this applies` block, `## 3. Recording rule` first paragraph

**Interfaces:**

- Consumes: `retro.md` body from Task 2.
- Produces: the trigger wording every adapter inherits. Section numbers written here are the **post-Task-4** numbers (checklist cites §4–§9, §12); Task 4 must not rewrite them.

- [ ] **Step 1: Repoint the intro sentence**

Replace these two lines of the first paragraph:

```text
This ritual turns finished work into durable lessons: record what went
well, what to continue, and what to stop; analyse the record into standing
```

with:

```text
This ritual turns a branch's verified work into durable lessons: record what
went well, what to continue, and what to stop; analyse the record into standing
```

- [ ] **Step 2: Replace the checklist**

Replace the whole block from `## Session-end checklist` through the closing fence before `## 1.` with:

````markdown
## Branch-end checklist

Copy this checklist and check items off as you complete them:

```
Retro progress:
- [ ] Consent gate resolved (§2)
- [ ] Branch work committed; no stray files swept in (§4)
- [ ] One entry added to the Retro entries section, newest first (§3)
- [ ] Entry scan marker written; unmarked bullets matched once (§5)
- [ ] Lesson counts, statuses, slots, and archive moves updated (§6, §7)
- [ ] Self-check passed (§12)
- [ ] One batched approval message sent; approved lessons queued (§8, §9)
- [ ] Entry committed as its own commit (§4)
- [ ] Branch pushed; pull request opened (§4)
```
````

- [ ] **Step 3: Replace §1**

Replace the three bullets plus the closing "Read-only sessions … record nothing." sentences with:

```markdown
- **Branch end** — when the branch's work is verified and a pull request is
  about to be requested. This is the only moment the ritual runs. A branch may
  carry several tasks and sessions; it still records exactly one entry, once,
  at this moment.
- **A skill is about to open the pull request** — when any skill or harness step
  (for example `finishing-a-development-branch`) is about to open a pull
  request for this branch, run the ritual first.
- **The user asks for a retrospective** — record at that point.
- **A branch is deleted or parked** — record then; dead ends are where the best
  lessons live.

Nothing else fires the ritual. **Task completion, session end and "the work
looks done" are not triggers.** Nothing is read or applied at the start of a
session or a plan, so the ritual never shapes work in advance; it turns verified
work into durable lessons.

Sessions that produced no commits, and branches abandoned without a pull request,
record nothing — unless the branch is deleted or parked, as above.
```

- [ ] **Step 4: Replace §3's opening paragraph**

Replace from `At session end, prepend **one** entry` through `so only its new bullets are analysed:` with:

```markdown
At branch end, prepend **one** entry at the top of the Retro entries section
(the third section of the main file, §11), newest first, using exactly this
shape. The slug is the branch name sanitised to the entry-slug style
(`fix/docker-compose-runtime` → `fix-docker-compose-runtime`), so a re-run after
PR fixups updates the existing entry in place instead of adding a second; an
in-place update removes that entry's scan marker (§5) so only its new bullets
are analysed. Derive the entry from **all commits on the branch since the merge
base** (`git log --format='%s%n%b' "$(git merge-base HEAD origin/main)..HEAD"`),
not from the current session alone: commit subjects and bodies are the primary
evidence, session context the supplement.
```

Leave the entry template fence and the "Ask the user the three questions …" paragraph unchanged.

- [ ] **Step 5: Verify no old trigger wording survives**

```powershell
Select-String -Path "$A\retro.md" -Pattern '^- \*\*(Session end|Analysis|Approval)\*\*'
Select-String -Path "$A\retro.md" -Pattern 'At session end'
```

Expected: no output from either command.

- [ ] **Step 6: Commit**

```powershell
git -C $A add retro.md
git -C $A commit -m "docs: trigger the retro ritual at branch end, from all branch commits"
```

---

### Task 4: Branch-end sequence section and renumbering

**Files:**

- Modify: `retro.md` — insert new `## 4.` after §3's last paragraph; renumber headings; fix in-prose cross-references
- Modify: `fixtures/retro-analysis-fixture.md` — section refs in the header comment

**Interfaces:**

- Consumes: Task 3's text (its §4–§9/§11/§12 references already assume the new numbering).
- Produces: the section order `1 When this applies … 4 Branch-end sequence … 13 Portability`, consumed by Task 6's adapters and Task 8's installed copy.

- [ ] **Step 1: Insert the new section**

Insert after §3's final paragraph (`… and no entry is ever deleted.`), before `## 4. Analysis rule`:

```markdown
## 4. Branch-end sequence

When the trigger fires, run these steps in this order, without skipping or
reordering:

1. **Commit the branch's work.** Stage everything the branch changed and commit
   it. Files that are plainly not part of the branch's work — scratch output, a
   stray untracked file — are never swept in: stop and ask about those instead.
2. **Record the entry** (§3), from all commits on the branch.
3. **Analyse** (§5): write the scan marker, link unmarked bullets, update counts,
   statuses, slots and archive moves (§6, §7).
4. **Self-check** the files by reading them back (§12).
5. **Request the batched approval** (§8); approved lessons are queued (§9).
6. **Commit the entry as its own commit** on the same branch, after the work
   commit. Never a separate branch, never a second pull request.
7. **Push** the branch.
8. **Open the pull request.** The entry ships inside it.
```

- [ ] **Step 2: Renumber headings, highest first**

Each replacement is exact text on its own line:

| Old                                     | New                                     |
| --------------------------------------- | --------------------------------------- |
| `## 12. Portability`                    | `## 13. Portability`                    |
| `## 11. Self-check`                     | `## 12. Self-check`                     |
| `## 10. File layout and retention`      | `## 11. File layout and retention`      |
| `## 9. Materialization targets`         | `## 10. Materialization targets`        |
| `## 8. Implementation workflow`         | `## 9. Implementation workflow`         |
| `## 7. Approval at session end`         | `## 8. Approval at session end`         |
| `## 6. Thresholds, statuses, and slots` | `## 7. Thresholds, statuses, and slots` |
| `## 5. Lesson model`                    | `## 6. Lesson model`                    |
| `## 4. Analysis rule`                   | `## 5. Analysis rule`                   |

- [ ] **Step 3: Fix in-prose cross-references**

| Location           | Old fragment                   | New fragment                    |
| ------------------ | ------------------------------ | ------------------------------- |
| §2 "Yes" bullet    | `create the main file (§10)`   | `create the main file (§11)`    |
| §2 "Yes" bullet    | `normalization comment (§4)`   | `normalization comment (§5)`    |
| §7 Statuses bullet | ``approve a `target` from §9`` | ``approve a `target` from §10`` |
| §12 Self-check     | `appear in the §10 order`      | `appear in the §11 order`       |

Then replace the whole §13 Portability paragraph with A's wording (the spec's portability rule, and B's "this file is the source of truth" is false for a published copy):

```text
This file is the repo-local source of truth. If a copy is published elsewhere,
keep its body byte-identical to this one; only the heading line and the
frontmatter may differ per harness, including the keys a harness requires
(`description`, `alwaysApply`, `trigger`) and the SKILL adapter's `name` and
`description`. Harnesses without sub-agent support cannot execute §8 and skip
it; do not add capability-specific fallback text.
```

becomes:

```text
This ritual is one text. Every published copy of it carries this body verbatim;
only each adapter's own heading line and frontmatter block may differ, including
the keys its harness requires (`description`, `alwaysApply`, `trigger`) and the
SKILL adapter's `name` and `description` frontmatter. Byte-sync outranks harness
capability differences: harnesses without sub-agent support are out of scope for
executing §9, and no capability-specific fallback text is added for them.
```

- [ ] **Step 4: Update the fixture's section references**

```powershell
Select-String -Path "$A\fixtures\retro-analysis-fixture.md" -Pattern '§\d+'
```

Then rewrite every hit with the map: `§4`→`§5`, `§5`→`§6`, `§6`→`§7`, `§9`→`§10`, `§10`→`§11`. The first hit (`analysis rule §4, lesson model §5, thresholds/statuses/slots §6, file layout §10`) becomes `analysis rule §5, lesson model §6, thresholds/statuses/slots §7, file layout §11`. Hits after line 30 exist — the grep output is authoritative; do not rely on this list alone.

- [ ] **Step 5: Verify section order and no stale references**

```powershell
Select-String -Path "$A\retro.md" -Pattern '^## \d+\.' | ForEach-Object { $_.Line }
Select-String -Path "$A\retro.md" -Pattern '§4\. Analysis|§9\. Materialization|§10 order|executing §8'
```

Expected: the first command prints, in order, `1 When this applies`, `2 Consent gate (always first)`, `3 Recording rule`, `4 Branch-end sequence`, `5 Analysis rule`, `6 Lesson model`, `7 Thresholds, statuses, and slots`, `8 Approval at session end`, `9 Implementation workflow`, `10 Materialization targets`, `11 File layout and retention`, `12 Self-check`, `13 Portability`. The second prints nothing.

- [ ] **Step 6: Commit**

```powershell
git -C $A add retro.md fixtures/retro-analysis-fixture.md
git -C $A commit -m "docs: add branch-end sequence section and renumber the ritual"
```

---

### Task 5: Approval timing and implementation scheduling

**Files:**

- Modify: `retro.md` — `## 8. Approval at session end`, `## 9. Implementation workflow`, §7 bullets that say `session-end`

**Interfaces:**

- Consumes: §8/§9 from Task 4.
- Produces: the batch contract (`ready` full, `deferred` one count line, past-threshold listed, approve/defer/adjust threshold) and the `chore/retro-<slug>` scheduling rule Task 8's installed copy inherits.

- [ ] **Step 1: List every remaining `session-end` occurrence**

```powershell
Select-String -Path "$A\retro.md" -Pattern 'session-end'
```

Expected: four lines — §2 Consent gate ("reach a session-end moment"), §7 Threshold ("session-end approval message"), §7 Statuses ("session-end batch"), §8 first bullet ("next session-end batch"). Rewrite each `session-end` as `branch-end`. The §8 paragraph's "At the end of the agent session" has no hyphen and does not match.

- [ ] **Step 2: Replace the §8 header and first paragraph**

Old header: `## 8. Approval at session end`.
Old paragraph: `At the end of the agent session, send one batched message listing every lesson that is `ready`or`deferred`, every candidate past its threshold without a valid target, and any newly recorded lesson whose proposed threshold is not the default. Include each lesson's statement, count, threshold, target, and source bullets. The user may approve, defer, adjust a threshold, or decline.`

New:

```markdown
## 8. Approval at branch end

At branch end, after the entry is analysed and before it is committed, send one
batched message. List, in this order: any queued lesson still unimplemented
(overdue, §9); every lesson that is `ready`, in full — statement, count,
threshold, target, source bullets; `deferred` lessons as a single count line;
and every candidate past its threshold without a valid target. The user may
approve, defer, or adjust a threshold. There is no decline in this batch.
```

- [ ] **Step 3: Drop decline and add the queue bullet**

Leave the silence bullet exactly as Step 1 left it (`… included in the next branch-end batch.`).

Delete the bullet that begins `- **Decline closes the lesson.**` entirely (its behaviour for already-archived lessons is unchanged; nothing is re-opened).

Insert after the silence bullet:

```markdown
- **Approval queues the lesson.** It stays `ready`, and its `meta.notes` gains
  `queued YYYY-MM-DD · <branch>`; implementation happens only after that pull
  request merges (§9).
```

- [ ] **Step 4: Add the queue-drain item to §9**

Insert after item 4 (`… without a third approval — not a push or merge to `main`/`master`.`):

```markdown
5. Drain the queue in a dedicated `chore/retro-<slug>` branch cut from the
   merged base **after** the pull request that queued the lesson merges — never
   inside that pull request, never before the merge. Any lesson still queued at
   the next branch-end is listed first in that batch as overdue (§8).
```

Renumber the old item 5 (`Retro bookkeeping — status change, source-link marking, section move —`) to item 6.

- [ ] **Step 5: Verify**

```powershell
Select-String -Path "$A\retro.md" -Pattern 'session-end'
Select-String -Path "$A\retro.md" -Pattern 'approve, defer, adjust a threshold, or decline'
Select-String -Path "$A\retro.md" -Pattern 'chore/retro-'
```

Expected: no output; no output; exactly one line containing `chore/retro-<slug>`.

- [ ] **Step 6: Commit**

```powershell
git -C $A add retro.md
git -C $A commit -m "docs: move approval to branch end and queue approved lessons"
```

---

### Task 6: Regenerate the six adapters

**Files:**

- Modify (bodies): `adapters/SKILL.md`, `adapters/AGENTS-MD-snippet.md`, `adapters/cline-rules.md`, `adapters/copilot-instructions.md`, `adapters/cursor-rule.mdc`, `adapters/windsurf-rules.md`
- Modify (frontmatter descriptions only): `adapters/SKILL.md:3`, `adapters/cursor-rule.mdc:2`

**Interfaces:**

- Consumes: `retro.md` body after Task 5 (canonical hash).
- Produces: six files whose body hash equals the canonical hash; the per-file trigger wording is whatever §1/§3 now say.

- [ ] **Step 1: Record the current layout so nothing moves**

| File                               | Frontmatter | Heading line (kept verbatim)               | Body starts after |
| ---------------------------------- | ----------- | ------------------------------------------ | ----------------- |
| `adapters/SKILL.md`                | lines 1–4   | 6 `# Plan retrospectives`                  | 6                 |
| `adapters/AGENTS-MD-snippet.md`    | none        | 1 `## Plan retrospectives (opt-in ritual)` | 1                 |
| `adapters/cline-rules.md`          | none        | 1 `# Plan retrospectives`                  | 1                 |
| `adapters/copilot-instructions.md` | none        | 1 `## Plan retrospectives (opt-in ritual)` | 1                 |
| `adapters/cursor-rule.mdc`         | lines 1–4   | 6 `# Plan retrospectives`                  | 6                 |
| `adapters/windsurf-rules.md`       | lines 1–3   | 5 `# Plan retrospectives`                  | 5                 |

- [ ] **Step 2: Rewrite the two frontmatter descriptions**

`adapters/SKILL.md:3` old: `description: Use at the end of any multi-step work — records a retrospective, analyses unmarked evidence into standing lessons, requests one batched approval, and implements approved lessons through sub-agents.`

New: `description: Use when a branch's work is verified and a pull request is about to be opened, or when the user asks for a retrospective, post-mortem, lessons-learned record, or to review what went well and what to stop.`

`adapters/cursor-rule.mdc:2` old: `description: Plan retrospectives - record a retrospective when work completes, analyze unmarked lessons, request batched approval, and materialize approved lessons via sub-agents`

New: `description: Plan retrospectives - record a retrospective before a branch's pull request, analyze unmarked lessons, queue approved lessons, and materialize them after that PR merges`

- [ ] **Step 3: Regenerate every body from `retro.md`**

```powershell
foreach ($f in 'SKILL.md','AGENTS-MD-snippet.md','cline-rules.md','copilot-instructions.md','cursor-rule.mdc','windsurf-rules.md') {
  $p = "$A\adapters\$f"
  $h = (Select-String -Path $p -Pattern '^#{1,2} Plan retrospectives' | Select-Object -First 1).LineNumber
  $prefix = Lines $p | Select-Object -First $h
  $body = Lines "$A\retro.md" | Select-Object -Skip 1
  WriteText $p (@($prefix) + @($body))
}
```

- [ ] **Step 4: Verify byte-sync**

```powershell
$canonical = BodyHash "$A\retro.md" 1
$rows = @(
  @('adapters\SKILL.md',6), @('adapters\AGENTS-MD-snippet.md',1), @('adapters\cline-rules.md',1),
  @('adapters\copilot-instructions.md',1), @('adapters\cursor-rule.mdc',6), @('adapters\windsurf-rules.md',5)
)
foreach ($r in $rows) { "{0} {1}" -f $r[0], ((BodyHash "$A\$($r[0])" ([int]$r[1])) -eq $canonical) }
```

Expected: six lines, each ending in `True`.

- [ ] **Step 5: Verify the trigger wording landed in every adapter**

```powershell
Select-String -Path "$A\adapters\*" -Pattern '\*\*Branch end\*\*' | Measure-Object | Select-Object -ExpandProperty Count
Select-String -Path "$A\adapters\*" -Pattern 'finishing-a-development-branch' | Measure-Object | Select-Object -ExpandProperty Count
Select-String -Path "$A\adapters\*" -Pattern '\*\*Session end\*\*'
```

Expected: `6`, then `6`, then no output.

- [ ] **Step 6: Commit**

```powershell
git -C $A add adapters
git -C $A commit -m "docs: regenerate all adapters from the per-branch canonical body"
```

---

### Task 7: README timing statements

**Files:**

- Modify: `README.md:3-6`, `README.md:53-55`, `README.md:75-77`, `README.md:145-151`, `README.md:189-198`

**Interfaces:**

- Consumes: the canonical body (wording only, no new rules).
- Produces: install docs that agree with the ritual; `retro.md` itself is already edited, so no `retro.md` change belongs here.

- [ ] **Step 1: Fix the opening paragraph (lines 3–6)**

Old: `An opt-in retrospective ritual for AI coding agents. At the end of every plan, the agent records what went well, what to keep doing, and what to stop doing. At the start of the next plan, those lessons are read back and applied as guidelines. The record is one markdown file in your project; …`

New: `An opt-in retrospective ritual for AI coding agents. Before opening the pull request for a branch, the agent records what went well, what to keep doing, and what to stop doing, analyses the record, and asks for one batched approval. Lessons that cross the threshold are promoted into repo-local rules, skills, agents, commands, or config entries. The record is one markdown file in your project; …`

- [ ] **Step 2: Fix the Claude Code bullet (lines 53–55)**

Old: `… the skill's description routes it: when verified multi-step work completes, Claude records an entry, analyses the evidence into standing lessons, and asks for one batched approval.`

New: `… the skill's description routes it: when a branch's verified work is about to open a pull request, Claude records the branch's entry, analyses the evidence into standing lessons, and asks for one batched approval.`

- [ ] **Step 3: Fix the Codex bullet (lines 75–77)**

Old: `… the agent reads .retro.md before designing or planning, and records after verified completion.`

New: `… the agent records the branch's entry before the pull request is opened.`

- [ ] **Step 4: Rewrite `## Using it with superpowers` (lines 145–151)**

Old: `Nothing to configure. When a planning framework is present (superpowers or any structured planning skill), the ritual anchors to it: the retrospective entry is recorded and analysed when the plan's own work is done and verified, and committed alongside that work. Without a framework, the same session-end trigger fires on any multi-step design or build work.`

New: `Nothing to configure. When a planning framework is present, the ritual anchors to the branch: the entry is recorded, analysed and committed as the last commit before the push, so it ships inside that branch's pull request. Skills that open pull requests themselves (for example `finishing-a-development-branch`) run the ritual first. Without a framework, the same branch-end trigger fires.`

- [ ] **Step 5: Fix the maintenance rule (lines 189–198)**

Old sentence: `[retro.md](retro.md) is the canonical ritual. Change it there first, then propagate the text verbatim to every file in [adapters/](adapters/) — no adapter may paraphrase, shorten, or extend it.`

New: the same sentence, followed by: `The canonical body now carries the self-check section that the installed OpenCode copy already used.`

- [ ] **Step 6: Verify**

```powershell
Select-String -Path "$A\README.md" -Pattern 'At the end of every plan|At the start of the next plan|after verified completion|session-end trigger|when verified multi-step work completes'
Select-String -Path "$A\README.md" -Pattern 'Before opening the pull request|branch-end trigger'
```

Expected: no output; at least three matching lines.

- [ ] **Step 7: Commit**

```powershell
git -C $A add README.md
git -C $A commit -m "docs: state that the ritual runs before the pull request"
```

---

### Task 8: Regenerate the adopting repo's installed skill

**Files:**

- Modify: `$B\.opencode\skills\plan-retrospectives\SKILL.md` (333 lines → canonical body + frontmatter)

**Interfaces:**

- Consumes: the canonical hash from Task 5/6.
- Produces: the installed copy the adopting repo's `AGENTS.md` points at.

- [ ] **Step 1: Write the file as frontmatter + canonical body**

```powershell
$p = "$B\.opencode\skills\plan-retrospectives\SKILL.md"
$header = @(
  '---',
  'name: plan-retrospectives',
  "description: Use when a branch's work is verified and a pull request is about to be opened, or when the user asks for a retrospective, post-mortem, lessons-learned record, or to review what went well and what to stop.",
  '---',
  '',
  '# Plan retrospectives'
)
WriteText $p (@($header) + @(Lines "$A\retro.md" | Select-Object -Skip 1))
```

- [ ] **Step 2: Verify only heading and frontmatter differ**

```powershell
BodyHash "$B\.opencode\skills\plan-retrospectives\SKILL.md" 6
BodyHash "$A\retro.md" 1
```

Expected: identical hashes. (Task 2 proved the two files' bodies matched before the flow change; this proves they still do.)

- [ ] **Step 3: Verify no old trigger wording survives in the installed copy**

```powershell
Select-String -Path "$B\.opencode\skills\plan-retrospectives\SKILL.md" -Pattern 'session end|Session end|session-end|at work end|end of task'
```

Expected: exactly one line — the deliberate negation in §1 (`Task completion, session end and "the work looks done" are not triggers.`). Nothing else.

- [ ] **Step 4: Prettier check (format only if it already fails on this file)**

```powershell
Set-Location $B
npx prettier --check ".opencode/skills/plan-retrospectives/SKILL.md"
```

Expected: `All matched files use Prettier code style!`. If it reports issues caused by this rewrite, run `npx prettier --write` on that one file and re-run `--check`; if it reports issues that already existed, fix only the lines this task touched.

- [ ] **Step 5: Commit**

```powershell
git -C $B add .opencode/skills/plan-retrospectives/SKILL.md
git -C $B commit -m "docs: install the per-branch retrospective skill"
```

---

### Task 9: `AGENTS.md` retro trigger

**Files:**

- Modify: `$B\AGENTS.md:97` (§Retrospectives bullet). Line 57 (§Git & PR workflow, "Session isolation") mentions PRs but not the ritual — leave it.

**Interfaces:**

- Consumes: the installed skill from Task 8.
- Produces: the repo rule that points at the new timing.

- [ ] **Step 1: Replace the timing clause**

Old fragment: `At work end, agents follow the installed `plan-retrospectives`skill at`.opencode/skills/plan-retrospectives/SKILL.md` to analyze the work, request one batched approval, and materialize lessons (subject to the skill's consent gate; if the file carries the opt-out marker, never record).`

New fragment: `Before opening the pull request, agents follow the installed `plan-retrospectives`skill at`.opencode/skills/plan-retrospectives/SKILL.md` to record and analyze the branch's work and request one batched approval; approved lessons are queued and implemented only after that PR merges (subject to the skill's consent gate; if the file carries the opt-out marker, never record).`

Everything else in line 97 and line 98 stays byte-identical.

- [ ] **Step 2: Verify no stale trigger remains**

```powershell
Select-String -Path "$B\AGENTS.md" -Pattern 'At work end|at work end|session end|end of task'
Select-String -Path "$B\AGENTS.md" -Pattern 'Before opening the pull request'
```

Expected: no output; exactly one matching line (line 97).

- [ ] **Step 3: Prettier check**

```powershell
Set-Location $B
npx prettier --check AGENTS.md
```

Expected: `All matched files use Prettier code style!` (the edit is one sentence inside an existing bullet, so no reflow is expected).

- [ ] **Step 4: Commit**

```powershell
git -C $B add AGENTS.md
git -C $B commit -m "docs: run the retro ritual before the pull request"
```

---

### Task 10: Push and open the PR

**Files:** none (git only).

**Interfaces:**

- Consumes: Tasks 8 and 9.
- Produces: a pushed branch and an open PR containing exactly those two file changes plus the branch's existing commits.

- [ ] **Step 1: Confirm the landing work is still uncommitted and untouched**

```powershell
git -C $B status --short
```

Expected: the two modified `gateway/src/main/webapp/app/modules/landing/…` files and the eight untracked landing docs/mockups, listed as `??`/` M`. None staged.

- [ ] **Step 2: Confirm the commit contents**

```powershell
git -C $B show --stat --oneline HEAD~1 HEAD
```

Expected: `AGENTS.md` and `.opencode/skills/plan-retrospectives/SKILL.md` only, across the two commits. No `landing` path.

- [ ] **Step 3: Push**

```powershell
git -C $B push
```

Expected: `fix/docker-compose-runtime` updated on `origin`.

- [ ] **Step 4: Open the PR**

```powershell
Set-Location $B
gh pr create --base main --head fix/docker-compose-runtime --title "Record retrospectives per branch, before the PR" --body "Moves the retro ritual from session end to branch end: one entry per branch, derived from all branch commits, committed before the push so it ships in this PR. Installs the regenerated skill and updates AGENTS.md. The landing-density files in this worktree are unrelated and are not part of this change."
```

Expected: a PR URL on stdout. If a PR for this branch already exists, `gh pr view` confirms it and the push in Step 3 updated it instead.

- [ ] **Step 5: Verify nothing else was staged**

```powershell
git -C $B status --short
git -C $B diff --cached --name-only
```

Expected: the same landing list as Step 1; empty staged list.

---

### Task 11: Final verification of both repositories

**Files:** none.

**Interfaces:**

- Consumes: everything above.
- Produces: the evidence that the branch is mergeable.

- [ ] **Step 1: Canonical body is identical in all eight published copies**

```powershell
$c = BodyHash "$A\retro.md" 1
@(
  @("$A\adapters\SKILL.md",6), @("$A\adapters\AGENTS-MD-snippet.md",1),
  @("$A\adapters\cline-rules.md",1), @("$A\adapters\copilot-instructions.md",1),
  @("$A\adapters\cursor-rule.mdc",6), @("$A\adapters\windsurf-rules.md",5),
  @("$B\.opencode\skills\plan-retrospectives\SKILL.md",6)
) | ForEach-Object { "{0} {1}" -f $_[0], ((BodyHash $_[0] ([int]$_[1])) -eq $c) }
```

Expected: seven lines, each ending in `True`.

- [ ] **Step 2: No trigger remnant anywhere**

```powershell
Select-String -Path "$A\retro.md","$A\README.md","$A\adapters\*","$B\AGENTS.md","$B\.opencode\skills\plan-retrospectives\SKILL.md" -Pattern 'At session end|At work end|at work end|end of task|session-end'
```

Expected: no output.

- [ ] **Step 3: Section order reads correctly in both copies**

```powershell
Select-String -Path "$A\retro.md","$B\.opencode\skills\plan-retrospectives\SKILL.md" -Pattern '^## (\d+\.|Branch-end checklist)' | ForEach-Object { "{0}:{1}:{2}" -f (Split-Path $_.Path -Leaf), $_.LineNumber, $_.Line }
```

Expected: each file shows `Branch-end checklist`, then sections `1`–`13` in order.

- [ ] **Step 4: Self-check section still present and numbered 12**

```powershell
Select-String -Path "$A\retro.md" -Pattern '^## 12\. Self-check' -Context 0,6
```

Expected: the heading plus its five bullets (sections order, caps, scan markers/links, no deletion/overwrite, no secrets).

- [ ] **Step 5: Fixture still consistent**

```powershell
Select-String -Path "$A\fixtures\retro-analysis-fixture.md" -Pattern '§\d+'
```

Expected: every reference resolves to an existing section number (§5 Analysis … §11 File layout); the EXPECTED RESULTS block is unchanged from before the branch.

- [ ] **Step 6: Only intended files changed**

```powershell
git -C $A status --short --branch
git -C $A diff --stat master...feat/per-branch-retro-flow
git -C $B status --short
git -C $B show --stat --oneline HEAD~1 HEAD
```

Expected: A clean on the feature branch; A's diff touches `retro.md`, `README.md`, the six `adapters/*`, `fixtures/retro-analysis-fixture.md`, the reconciliation doc and this plan; B shows the same landing files as before plus the two committed files.

- [ ] **Step 7: Integrate repo A locally (no remote)**

```powershell
git -C $A switch master
git -C $A merge --ff-only feat/per-branch-retro-flow
git -C $A log --oneline -1
```

Expected: fast-forward, no merge commit; the log shows the last retro-flow commit.
