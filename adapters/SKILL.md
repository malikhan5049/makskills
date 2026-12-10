---
name: plan-retrospectives
description: Use when a branch's work is verified and a pull request is about to be opened, or when the user asks for a retrospective, post-mortem, lessons-learned record, or to review what went well and what to stop.
---

# Plan retrospectives

Every team of one learns the same lesson twice because nothing was written
down. This ritual turns a branch's verified work into durable lessons: record what went
well, what to continue, and what to stop; analyse the record into standing
lessons; then promote a recurring lesson — with human approval — into something
the project always loads (a repo-local `AGENTS.md` rule, a `.opencode/` skill,
agent, command, plugin, or setting, or a repo-local environment or MCP config
entry). The record lives in a small set of markdown files in the project; the
ritual works with any coding agent.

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

## 1. When this applies

- **Branch end** — when the branch's work is verified and a pull request is
  about to be requested. This is the default moment the ritual runs; the two
  triggers below (explicit user request, branch deleted or parked) are its only
  exceptions. A branch may carry several tasks and sessions; it still records
  exactly one entry for the branch.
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

## 2. Consent gate (always first)

The first time you reach a branch-end moment in a project with no
retrospective file, ask the user once:

> Want me to keep a retrospective record for this project? (what went well /
> what to continue / what to stop, carried into future plans)

- **Yes** → create the main file (§11) with a `# Retrospectives` heading and
  the `source_id` normalization comment (§5), then record the entry.
- **No, or no answer** → create the file with this line as its entire first
  line: `<!-- plan-retrospectives: opted out YYYY-MM-DD -->` (today's date).
  Never ask again in this project. Never record in it.
- **File already exists** → consent is already given or already declined:
  marker present → do nothing, ever; entries in this ritual's format →
  proceed silently. Neither marker nor entries → ask the question above
  before your first write, then treat the answer as above.

Never ask twice. Silence is respected permanently.

## 3. Recording rule

At branch end, prepend **one** entry at the top of the Retro entries section
(the third section of the main file, §11), newest first, using exactly this
shape. The other § 1 triggers — an explicit user request, or a branch deleted or
parked — record the same way. The slug is the branch name sanitised to the
entry-slug style
(`fix/docker-compose-runtime` → `fix-docker-compose-runtime`), so a re-run after
PR fixups updates the existing entry in place instead of adding a second; an
in-place update removes that entry's scan marker (§5) so only its new bullets
are analysed. Derive the entry from **all commits on the branch since the merge
base**: the default branch's merge base (git merge-base HEAD origin/main, or
`git merge-base HEAD origin/master` when that is the default) or, in a repo with
no remote, the commit the branch was cut from; then
`git log --format='%s%n%b' "<base>..HEAD"`. Do not derive it from the current
session alone: commit subjects and bodies are the primary evidence, session
context the supplement.

```markdown
## YYYY-MM-DD · Plan <n | Ad-hoc> · <short-slug>

**Headline:** <one sentence>

**Went well:**

- <item>

**Continue:**

- <item>

**Stop:**

- <item>
```

Ask the user the three questions in their own words when the work did not
make them obvious. Keep entries terse: one bullet per item, no essays. `n` is
the highest existing plan number in the file plus 1. Existing entries are
never edited after the branch that produced them has ended — the in-place
update above is the only exception — and no entry is ever deleted.

## 4. Branch-end sequence

When the trigger fires, run these steps in this order, without skipping or
reordering:

1. **Commit the branch's work.** Stage everything the branch changed and commit
   it. Files that are plainly not part of the branch's work — scratch output, a
   stray untracked file — are never swept in. If one is present, stop before
   the work commit and before the push: leave the tree as it is (staged or
   unstaged, nothing committed or pushed further), ask which paths belong to
   the branch, and resume only after the answer. Never commit or push an
   unrelated file just to unblock the sequence.
2. **Record the entry** (§3), from all commits on the branch.
3. **Analyse** (§5): write the scan marker, link unmarked bullets, update counts,
   statuses, slots and archive moves (§6, §7).
4. **Self-check** the files by reading them back (§12).
5. **Request the batched approval** (§8); approved lessons are queued (§9).
6. **Commit the entry as its own commit** on the same branch, after the work
   commit. Never a separate branch, never a second pull request.
7. **Push** the branch.
8. **Open the pull request.** The entry ships inside it.

## 5. Analysis rule

Analysis runs immediately after each new entry is appended, performed by the
orchestrator itself rather than by a sub-agent.

- **Scan each entry once, and mark it.** A retro entry is analysed exactly
  once — when it is appended, or when it first enters the corpus during
  backfill or migration. Immediately after the scan, write an HTML comment on
  the entry: `<!-- scanned: #<hash of the entry heading> -->`. An entry
  without a marker is unscanned; an entry with one is never rescanned. The
  marker is what makes "one count per entry" enforceable. Bullets already
  recorded as a source are never counted again - including after the §3
  in-place update removes the marker - so an entry gives any lesson at most one
  count however often it is re-analysed.
- **Match unmarked bullets by meaning.** Every bullet of the entry that is not
  already marked materialized is compared, by meaning rather than by exact
  wording, against the slugs and statements of the current lesson set,
  including archived lessons. Record as a source link every bullet that
  contributes to a lesson.
- **One count per entry.** A distinct lesson matched by an entry receives
  exactly one count from that entry, even when several bullets of the entry
  express it. A bullet that contributed to two lessons stays analyzable for
  the other one.
- **Match transparently.** Every match is written onto the lesson as a source
  link, identified by the `source_id` hash defined below. No visible IDs are
  added to entries.
- **Counts come from new entries only.** Recurrence is what promotes a lesson;
  an archived lesson revives when a newly scanned entry matches its slug,
  keeping its old count and gaining that entry's one count.
- **Materialized lessons are recognized, not re-mined.** A future entry that
  expresses an already materialized lesson is identified by slug and otherwise
  ignored.

**Determinism.** Analysis must be reproducible: re-scanning the same corpus
with the same lesson set must produce the same links. When a bullet could
match more than one lesson, link it to the lesson with the highest count, then
the earliest `meta.first_seen`, then the lexicographically smallest slug, and
record the choice in `meta.notes`. Once a link is written, it stands; later
runs do not relink it.

**`source_id`.** A `#` followed by six lowercase hex characters of SHA-1 over
the UTF-8 string
`"<entry heading without the leading '## '>|<section>|<whitespace-normalized bullet text>"`,
where section is `Went well`, `Continue`, or `Stop`, and
whitespace-normalization trims and collapses internal runs of spaces to one
space. This definition is the single source of truth; mirror it in the comment
at the top of the main file. Keep the length fixed at six characters — changing
it invalidates every link already written.

The **scan marker** hash is the same construction without the section and
bullet: six lowercase hex characters of SHA-1 over the UTF-8 entry heading
without the leading `## `, prefixed with `#`.

**Existing entries.** Entries written before scan markers existed are
considered scanned when any of their bullets already appears as a source link:
add the marker using the scan marker hash, never rescan them. If none of their bullets is linked, scan
them now and add the marker.

## 6. Lesson model

Each standing lesson carries seven fields:

| Field        | Meaning                                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------------------------- |
| `statement`  | One terse, behavioural, plan-agnostic sentence ("we do X when Y").                                             |
| `slug`       | Stable identifier assigned on first sighting; reused across entries and archives.                              |
| `source_ids` | Hashes of the contributing bullets, one per lesson-bullet link; displayed as `**Sources:**` in lesson records. |
| `count`      | Number of distinct retro entries that have contributed evidence.                                               |
| `threshold`  | Count at which the lesson becomes `ready`; default `2`.                                                        |
| `status`     | `candidate`, `ready`, `deferred`, `materialized`, or `archived`.                                               |
| `target`     | Always-loaded destination. May be empty for a `candidate`; required for `ready`.                               |

The lesson record also carries a small `meta` bookkeeping block: `first_seen`,
`implementation_ref`, `notes`, and per-link state on each source id (`open` /
`materialized`). It adds no lesson semantics, though `first_seen` also breaks
ordering ties.

A lesson in the file looks like this:

```markdown
### <slug>

- **Statement:** <one behavioural sentence>
- **Count:** 1 / threshold 2
- **Status:** candidate
- **Target:** <destination, or empty>
- **Sources:** <entry heading · section · bullet hash>
- **Meta:** first_seen YYYY-MM-DD · notes · link state
```

## 7. Thresholds, statuses, and slots

- **Threshold.** Default `2`, proposed by the agent when the lesson is first
  recorded. Raise it for a lesson that is cheap to satisfy or likely to recur
  trivially; lower it to `1` only for a safety- or data-loss rule. The user
  may override it in any branch-end batch that lists the lesson, and the new
  value persists.
- **Statuses.** `candidate`, `ready`, `deferred`, `materialized`, and
  `archived`. A `candidate` becomes `ready` when `count >= threshold` **and**
  a valid target exists; a lesson past its threshold without a valid target
  stays `candidate`, still listed in the branch-end batch so the user can
  supply or approve a `target` from §10, which the agent proposes in that same
  batched message. An unapproved lesson becomes `deferred` and keeps
  accumulating count. An approved lesson stays `ready` through design and
  implementation, and becomes `materialized` only when its reviewed patch is
  verified. A lesson already satisfied by an existing repo rule may be
  `materialized` at any count, with `implementation_ref` naming that rule and
  `meta.notes` recording the mapping.
- **Slots.** `candidate`, `ready`, and `deferred` share a maximum of **5**
  active slots. `materialized` and `archived` sit outside the slot count as
  history.
- **Eviction.** When a new candidate needs a slot and all five are occupied,
  evict the lowest-count `candidate` first, then the lowest-count `deferred`;
  ties go to the lesson with the earliest `meta.first_seen`. Evicted lessons
  become `archived` with their count intact and move to the archive file;
  counts persist for as long as a lesson stays in the archive file. Backfill
  overflow follows the same rule.
- **Ready is never evicted.** If all five slots hold `ready` lessons, the
  incoming candidate or revived lesson is archived immediately instead of
  demoting a ready lesson, so the cap never exceeds five. It keeps the count
  that triggered the attempt — a brand-new candidate archived this way keeps
  the count of 1 from its triggering entry.
- **Blocked promotion.** While all five slots hold `ready` lessons, an
  archived lesson that reaches count `3` is included in the next approval
  batch, flagged `blocked`, so the user can free a slot by implementing or
  declining one of the ready lessons.
- **Archived lessons stay in the corpus.** They live in the archive file but
  are still matched against newly scanned entries. A match revives the lesson
  with its old count plus that entry's one count; if all slots are full with
  ready lessons, it stays archived.

## 8. Approval at branch end

At branch end, after the entry is analysed and before it is committed, send one
batched message. List, in this order: any queued lesson still unimplemented
(overdue, §9); every lesson that is `ready`, in full — statement, count,
threshold, target, source bullets; `deferred` lessons as a single count line;
and every candidate past its threshold without a valid target. The user may
approve, defer, or adjust a threshold. Decline is never offered in this batch.

- **Silence, deferral, or no answer means no implementation.** The lesson moves
  to `deferred`, persists in the file with its count, and is included in the
  next branch-end batch.
- **Approval queues the lesson.** It stays `ready`, and its `meta.notes` gains
  `queued YYYY-MM-DD · <branch>`; implementation happens only after that pull
  request merges (§9).
- **Decline outside the batch still closes the lesson.** If the user explicitly
  asks to decline a lesson outside this batch, it gets no implementation and no
  further batch prompts: it is recorded as `archived` with the reason in
  `meta.notes`, and later scans do not revive it unless the user explicitly
  reopens it.
- **Approval is not authorization to build.** Every approved lesson, however
  trivial, gets its own separate design approval before any file changes.
  **REQUIRED SUB-SKILL:** Use `superpowers:brainstorming`, then
  `superpowers:writing-plans`, for that gate.
- **Never implement without approval.** Nothing is applied automatically from
  the recording or analysis step.

## 9. Implementation workflow

1. After design approval, a medium-tier implementer subagent builds the change
   in its own branch and worktree.
2. A separate medium-tier reviewer with fresh context verifies the patch
   against the approved design.
3. If design or review fails, the lesson returns to `ready` with a note in
   `meta.notes`, and its source bullets stay unmarked.
4. If review passes, the orchestrator updates retro bookkeeping on that branch
   without asking again. "Automatic" means no extra approval — not a push
   or merge to `main` / `master`.
5. Drain the queue in a dedicated `chore/retro-<slug>` branch cut from the
   merged base **after** the pull request that queued the lesson merges — never
   inside that pull request, never before the merge. Any lesson still queued at
   the next branch-end is listed first in that batch as overdue (§8).
6. Retro bookkeeping — status change, source-link marking, section move —
   travels in the same branch and pull request as the target change. Rebase
   onto the latest base before opening the PR, and merge through the normal
   pull request flow. Never push directly to `main` / `master`.

## 10. Materialization targets

Allowed destinations are repo-local only:

- `AGENTS.md` files, at the root or per service where applicable.
- Anything under a repo-local `.opencode/`: skills, agents, commands, config,
  plugins, and MCP server settings.
- Repo-local environment files: `.env.example`, env templates, config keys,
  and non-secret variable names.
- Repo-local OpenCode environment config and MCP server `env` blocks.

Not allowed: user-global `~/.opencode` or `~/.config`, global npm/apt/brew
installs, system services, secret values, real `.env` values, or changes to
files outside the repo.

When implementation is verified, mark only the specific lesson-bullet links
that produced the lesson, move the lesson to `## Materialized lessons` with its
`meta.implementation_ref`, and close its evidence so it is not re-mined.

## 11. File layout and retention

- **Main file:** `.retro.md` at the project root. If
  `docs/superpowers/retrospectives.md` already exists, use it instead. Never
  create a second main file.
- **Archive file:** `docs/superpowers/retrospectives-archive.md` — the single
  deliberate exception to "never create a second data file", because retention
  and lesson history need somewhere to live outside the main file. Create it
  when the first entry or lesson moves there.

Main file sections, in order:

1. `## Standing lessons` — at most 5 active lessons, ordered by descending
   `count`, ties broken by the earliest `meta.first_seen`.
2. `## Materialized lessons` — completed lessons with
   `meta.implementation_ref`.
3. Retro entries — newest first, template unchanged. Keep the **3 newest**
   entries in the main list; older entries move to the archive file. No
   `## Archive` section remains in the main file.

Archive file sections, in order:

1. Archived retro entries, newest first.
2. `## Archived lessons` — evicted lessons with their counts.

Migration moves any existing `## Archive` entries into the archive file.
Nothing is deleted, and when writing to an existing file use this ritual's
template for new entries without modifying existing ones.

**Concurrent sessions.** If two sessions share the repository, re-read the
main file immediately before writing and merge instead of overwriting. Never
renumber or rewrite another session's entries.

## 12. Self-check

Before reporting the ritual complete, verify by reading the files back:

- Main file sections appear in the §11 order.
- At most 5 active lessons and at most 3 retro entries.
- Every retro entry has a scan marker, and every written source link resolves
  to a lesson.
- No entry was deleted or rewritten, and no opt-out marker was overwritten.
- No secret values were copied into any lesson target.

## 13. Portability

This ritual is one text. Every published copy of it carries this body verbatim;
only each adapter's own heading line and frontmatter block may differ, including
the keys its harness requires (`description`, `alwaysApply`, `trigger`) and the
SKILL adapter's `name` and `description` frontmatter. Byte-sync outranks harness
capability differences: harnesses without sub-agent support are out of scope for
executing §9, and no capability-specific fallback text is added for them.
