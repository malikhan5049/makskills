---
name: plan-retrospectives
description: Use at the end of any multi-step work — records a retrospective, analyses unmarked evidence into standing lessons, requests one batched approval, and implements approved lessons through sub-agents.
---

# Plan retrospectives

Every team of one learns the same lesson twice because nothing was written
down. This ritual fixes that. When a piece of work finishes, the agent records
what went well, what to keep doing, and what to stop doing. Right after the
record, those observations are analysed into standing lessons, and a lesson
that keeps recurring is promoted — with human approval — into something the
project always loads: a repo-local `AGENTS.md` rule, a repo-local `.opencode/`
skill, agent, command, plugin, or setting, or a repo-local environment or MCP
config entry. The record lives in a small set of markdown files in the
project; the ritual itself lives here and works with any coding agent, with or
without a planning framework.

## 1. When this applies

- **Session end** — when a piece of work is done and verified, and before you
  report completion. This is the only moment the ritual runs. Nothing is read
  or applied at the start of a session or a plan, so the ritual never shapes
  work in advance; it turns finished work into durable lessons.
- **Analysis** — immediately after the entry from that session end is appended.
- **Approval** — once, in a single batched message at the end of the agent
  session that wrote the entry.

## 2. Consent gate (always first)

The first time you reach a session-end moment in a project with no
retrospective file, ask the user once:

> Want me to keep a retrospective record for this project? (what went well /
> what to continue / what to stop, carried into future plans)

- **Yes** → create the file (see §10) with a `# Retrospectives` heading, then
  record the entry.
- **No, or no answer** → create the file with this line as its entire first
  line: `<!-- plan-retrospectives: opted out YYYY-MM-DD -->` (today's date).
  Never ask again in this project. Never record in it.
- **File already exists** → consent is already given or already declined:
  marker present → do nothing, ever; entries in this ritual's format →
  proceed silently. Neither marker nor entries → ask the question above
  before your first write, then treat the answer as above.

Never ask twice. Silence is respected permanently.

## 3. Recording rule

At session end, prepend **one** entry at the top of the main list, newest
first, using exactly this shape. If the newest entry already matches today's
date and this work's slug, update it in place instead of adding a second entry:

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
never edited after the session that wrote them — the in-place update above is
the only exception — and no entry is ever deleted.

## 4. Analysis rule

Analysis runs immediately after each new entry is appended, performed by the
orchestrator itself rather than by a sub-agent.

- **Scan each entry once.** A retro entry is scanned exactly once — when it is
  appended, or when it first enters the corpus during backfill or migration.
  Entries that have already been scanned are never rescanned.
- **Match unmarked bullets by meaning.** At that scan, every bullet of the
  entry that is not already marked materialized is compared, by meaning
  rather than by exact wording, against the slugs and statements of the
  current lesson set, including archived lessons. Record as a source link
  every bullet that contributes to a lesson.
- **One count per entry.** A distinct lesson matched by an entry receives
  exactly one count from that entry, even when several bullets of the entry
  express it. A bullet that contributed to two lessons stays analyzable for
  the other one.
- **Match transparently.** Every match is written onto the lesson as a source
  link, identified by a stable hash of entry heading plus section (Went well /
  Continue / Stop) plus the whitespace-normalized bullet text. No visible IDs
  are added to entries.
- **Counts come from new entries only.** Recurrence is what promotes a lesson;
  an archived lesson revives when a newly scanned entry matches its slug,
  keeping its old count and gaining that entry's one count.
- **Materialized lessons are recognized, not re-mined.** A future entry that
  expresses an already materialized lesson is identified by slug and otherwise
  ignored.

Analysis is deterministic: the same corpus always yields the same set of
lessons and counts. Determinism does not license rescans — each entry is still
scanned exactly once, as above.

The exact normalization behind each `source_id` is pinned in a comment at the
top of the retro data file and must be applied before any bullet is linked or
counted.

## 5. Lesson model

Each standing lesson carries seven semantic fields:

| Field | Meaning |
| --- | --- |
| `statement` | One terse, behavioural, plan-agnostic sentence ("we do X when Y"). |
| `slug` | Stable identifier assigned on first sighting; reused across entries and archives. |
| `source_ids` | Hashes of the contributing bullets, one per lesson-bullet link; displayed as `**Sources:**` in lesson records. |
| `count` | Number of distinct retro entries that have contributed evidence. |
| `threshold` | Count at which the lesson becomes `ready`; default `2`. |
| `status` | `candidate`, `ready`, `deferred`, `materialized`, or `archived`. |
| `target` | Always-loaded destination. May be empty for a `candidate`; required for `ready`. |

A small non-semantic `meta` block is permitted for bookkeeping the behaviours
require: `first_seen`, `implementation_ref`, `notes`, and per-link state on
each `source_ids` entry (`open` / `materialized`). These keys carry
bookkeeping only and add no lesson semantics.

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

## 6. Thresholds, statuses, and slots

- **Threshold.** Default `2`, proposed by the agent when the lesson is first
  recorded. The user may override it in the session-end approval message, and
  the new value persists.
- **Statuses.** `candidate`, `ready`, `deferred`, `materialized`, and
  `archived`. A `candidate` becomes `ready` when `count >= threshold` **and**
  a valid target exists; a lesson past its threshold without a valid target
  stays `candidate`, still listed in the session-end batch so the user can
  supply or approve a `target` from §9, which the agent proposes in that same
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
- **Archived lessons stay in the corpus.** They live in the archive file but
  are still matched against newly scanned entries. A match revives the lesson
  with its old count; if all slots are full with ready lessons, it stays
  archived.

## 7. Approval at session end

At the end of the agent session, send one batched message listing every lesson
that is `ready` or `deferred`, each with its statement, count, threshold,
target, and source bullets. The user may approve, defer, adjust a threshold, or
decline.

- **Silence, deferral, or no answer means no implementation.** The lesson moves
  to `deferred`, persists in the file with its count, and is included in the
  next session-end batch.
- **Decline closes the lesson.** A declined lesson gets no implementation and
  no further batch prompts: it is recorded as `archived` with the reason in
  `meta.notes`, and later scans do not revive it unless the user explicitly
  reopens it.
- **Approval is not authorization to build.** Every approved lesson, however
  trivial, gets its own separate design approval through the normal
  brainstorming and design-doc gate before any file changes.
- **Never implement without approval.** Nothing is applied automatically from
  the recording or analysis step.

## 8. Implementation workflow

1. After design approval, a `@medium` implementer builds the change in its own
   branch and worktree.
2. A separate `@medium` reviewer with fresh context verifies the patch against
   the approved design.
3. If design is rejected or review fails, the lesson returns to `ready` with a
   note in `meta.notes`, and its source bullets stay unmarked.
4. If review passes, the orchestrator updates retro bookkeeping on that branch
   without a third approval. "Automatic" means no third approval — not a push
   or merge to `main` / `master`.
5. Retro bookkeeping — status change, source-link marking, section move —
   travels in the same branch and pull request as the target change. Rebase
   onto the latest base before opening the PR; merging follows the normal pull
   request flow.
6. Each lesson implementation gets its own branch and pull request in the
   affected repo. Never push directly to `main` / `master`.

## 9. Materialization targets

Allowed destinations are repo-local only:

- `AGENTS.md` files, at the root or per service where applicable.
- Anything under a repo-local `.opencode/`: skills, agents, commands, config,
  plugins, and MCP server settings.
- Repo-local environment files: `.env.example`, env templates, config keys,
  and non-secret variable names.
- OpenCode environment config and MCP server `env` blocks, when repo-local.

Not allowed: user-global `~/.opencode` or `~/.config`, global npm/apt/brew
installs, system services, secret values, real `.env` values, or changes to
files outside the repo.

When implementation is verified, mark only the specific lesson-bullet links
that produced the lesson. Materialized lessons move to `## Materialized
lessons` with their `meta.implementation_ref`, and their evidence is closed so
it is not re-mined.

## 10. File layout and retention

- **Default main file:** `.retro.md` at the project root. If
  `docs/superpowers/retrospectives.md` already exists, use it instead. Never
  create a second data file in a project that has one.
- **Archive file:** `docs/superpowers/retrospectives-archive.md`. This is the
  single deliberate exception to "never create a second data file": the
  archive file exists because retention and lesson history need somewhere to
  live outside the main file.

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

## 11. Portability

This ritual is one text. Every published copy of it carries this body
verbatim; only each adapter's own heading line and frontmatter block may
differ, including the keys its harness requires (`description`, `alwaysApply`,
`trigger`) and the SKILL adapter's `name` and `description` frontmatter.
Byte-sync outranks harness capability differences: harnesses without
sub-agent support are out of scope for executing §8, and no
capability-specific fallback text is added for them.
