# Per-branch retrospective flow — design

Date: 2026-12-11
Status: awaiting approval

## Intent and why

The ritual currently triggers at **session end**. A session is an arbitrary slice
of work: it can cover half a task, or three tasks, and it ends whenever the chat
does. The unit of work in the adopting repo is the **branch** — one main task plus
its cross-cutting follow-ups — and the moment the work is trustworthy is when
verification has passed and a pull request is about to be requested.

Consequences of the session-end trigger today:

- one coherent story gets split across entries, or several stories get welded into one;
- cross-cutting work done in later sessions on the same branch lands in a different entry;
- an entry can be written mid-task, before the work is verified;
- nothing enforces it at all — there is no hook, template or CI check, so it fires only when the agent remembers.

Recording once per branch, immediately before the PR, fixes all four: the entry
describes verified work, covers everything the branch did, and rides in the same
branch and PR as that work.

## Goals

1. One retro entry per **branch**, recorded **before PR creation** — whether the PR
   is requested by the user or attempted by a skill (e.g. `finishing-a-development-branch`).
2. The branch-end sequence is fixed and explicit:
   `commit remaining branch work → record entry (from all branch commits) →
   post-record analysis → commit the entry → push → open PR`.
3. The entry is an ordinary commit **inside** the branch, so the PR contains it.
4. Approval of ready lessons happens at the same moment; approved lessons are
   **queued** and implemented in a dedicated branch cut after the PR merges.
5. Both distributed copies are updated in lockstep: the origin project
   (`V:\Dev\Projects\plan-retrospectives`) and the installed copy
   (`.opencode/skills/plan-retrospectives/SKILL.md`).

## Non-goals

- No CI gate, no PR template, no plugin or harness hook. The flow stays
  agent-driven; a mechanical gate is a separate decision and out of scope.
- No separate retro branch and no second PR: the entry is **one commit inside the
  feature branch**, so it ships in that branch's PR.
- No firing at task completion or session end — see Trigger.
- No change to the entry schema, `source_id`, scan markers, lesson counts,
  thresholds, slots or archive mechanics. This is a trigger-and-cadence change:
  existing records need no migration.
- No change to the implementation mechanics (§8): implementer branch, separate
  reviewer, bookkeeping in the same PR all stay as written.
- No per-task entries inside one branch. The main task and its cross-cutting
  work share the branch's single entry.

## Anti-goals

- An entry that is not included in the pushed branch.
- Auto-committing untracked files that were not part of the branch's work.
- Writing the entry before verification has passed.
- Two copies that disagree, or a diff that widens the existing drift.

## Constraints

- The two copies already drifted: the installed copy carries an extra
  `## 11. Self-check` section the canonical body lacks. The origin project also
  publishes five condensed adapters (`AGENTS-MD-snippet.md`, `cline-rules.md`,
  `copilot-instructions.md`, `cursor-rule.mdc`, `windsurf-rules.md`) that each
  restate the trigger in their own words.
- The origin project has **no remote** and no build, tests or CI: markdown only.
  The adopting repo forbids pushing to `main` and requires a PR.
- The portability rule allows only the heading and frontmatter to differ between
  copies.

## Approaches considered

1. **Patch each copy independently** — smallest diff per file, keeps the drift.
   Rejected: two sources of truth, and the drift widens with every change.
2. **Canonicalise on the richer body** — take the installed copy's structure
   (which already includes Self-check), apply the flow once, regenerate both
   copies and the adapters from that body. **Chosen.**
3. **Rebuild from the canonical 274-line body** — rejected: it would drop the
   Self-check section that is already installed and in use.

## Decisions

### Trigger (§1)

Three triggers, any of which is sufficient:

- the branch's work is verified and a pull request is about to be requested;
- any skill or harness step is about to open a pull request for this branch
  (for example `finishing-a-development-branch`) — the retro step runs first;
- the user asks for a retrospective.

Sessions that produced no commits, and branches abandoned without a PR, record
nothing **unless** the branch is deleted or explicitly parked — then the entry is
recorded at that point, because dead ends are where the best lessons live.

Nothing else fires the ritual. **Task completion, session end and "the work looks
done" are explicitly not triggers.** A branch may carry several tasks; it still
records exactly one entry, once, at the branch-end moment. The existing wordings
"at session end", "at work end" and "end of task" are all replaced by this rule.

### Recording (§3)

- Slug is the **branch name** (sanitised to the entry-slug style), so a re-run
  after PR fixups updates the existing entry in place instead of adding a second.
- The entry is derived from **all commits on the branch** (`merge-base..HEAD`),
  not from the current session alone: commit subjects and bodies are the primary
  evidence, with session context as the supplement. Bullets stay terse.
- The entry is committed as its **own commit on the same feature branch** — never
  on a separate branch — after the work commit, so it ships inside that branch's
  PR and the history stays legible.

### Branch-end sequence (new section)

`commit remaining branch work → record entry → analysis (§4) + markers + counts →
self-check → commit the entry → push → open PR`

The commit step stages **all of the branch's work**. Files that are plainly not
part of it — scratch output, a stray untracked file — are never swept in: stop
and ask about those instead.

### Approval (§7)

Moves to the same branch-end moment, after analysis. The batch lists `ready`
lessons in full, deferred lessons as a single count line, and any candidate past
threshold without a target. Choices: approve, defer, adjust threshold.
**Decline is removed from this batch** — it is permanent and does not belong one
keystroke away at the busiest moment.

### Implementation scheduling (§8 addition)

Approval queues the lesson (`meta.notes`: `queued YYYY-MM-DD · <branch>`). The
queue is drained in a dedicated `chore/retro-<slug>` branch cut from the merged
base **after** the PR merges — never inside the current PR, never before the
merge. Any lesson still queued at the next branch-end is listed **first** in that
batch as overdue, so nothing rots silently without reading the file at session
start.

### Retention (§10)

Unchanged mechanically. Three newest entries in the main file now means the last
three branches; older entries still move to the archive and still match.

## Files to change

Origin project (`V:\Dev\Projects\plan-retrospectives`):

- `retro.md` — **canonical body** (`README.md` §Maintenance rule: change it
  here first, then propagate verbatim): trigger, recording, new branch-end
  section, approval timing, implementation scheduling, Self-check reconciled.
- `adapters/SKILL.md` and the five condensed adapters — regenerated from
  `retro.md`; only each file's heading line and frontmatter may differ.
- `adapters/AGENTS-MD-snippet.md`, `adapters/cline-rules.md`,
  `adapters/copilot-instructions.md`, `adapters/cursor-rule.mdc`,
  `adapters/windsurf-rules.md` — trigger and ordering wording.
- `README.md` — anywhere it describes *when* the ritual runs.
- `retro.md` — only if it restates the trigger.
- This design doc, plus a plan under `docs/superpowers/plans/`.

Adopting repo (`.opencode/skills/plan-retrospectives/SKILL.md` and `AGENTS.md`):

- Installed copy regenerated from the canonical body with the frontmatter kept.
- `AGENTS.md` §Retrospectives: "at work end" → "before opening the pull request".

## Verification

- Section order and self-check from the skill's own self-check section pass on the
  resulting file.
- `grep` for `session end` / `at work end` / `end of task` finds no trigger
  wording left in either copy or in the adopting repo's `AGENTS.md`, aside from
  deliberate history references.
- Both copies differ only in heading and frontmatter.
- The analysis fixture still produces the documented result.
- No build or test suite exists in the origin project; the adopting repo's
  markdown-only change needs no test run, only a prettier pass.

## Left to the builder

- Exact wording of the new trigger and branch-end sequence.
- Whether the five condensed adapters get the full sequence or a short block plus
  a pointer to the skill body.
- How much of the installed copy's extra content beyond Self-check survives the
  reconciliation (diff first; anything repo-specific must not be silently dropped).
