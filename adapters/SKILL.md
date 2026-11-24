---
name: plan-retrospectives
description: Use when starting or finishing any multi-step design, planning, or build work — injects past lessons before planning and records a retrospective after completion. Reads the project's retrospective file (what went well / what to continue / what to stop) and applies it as guidelines before any design or task breakdown; asks once per project whether to keep the record, records one terse entry when work is done and verified.
---

# Plan retrospectives

Every team of one learns the same lesson twice because nothing was written
down. This ritual fixes that: when a piece of work finishes, the agent records
what went well, what to keep doing, and what to stop doing. When the next
piece of work begins, those lessons are read back and applied as guidelines.
The record lives in one markdown file in the project; the ritual itself lives
here and works with any coding agent, with or without a planning framework.

## 1. When this applies

- **Plan start** — Before you design, plan, or build anything that takes more
  than trivial steps — before producing any design document or task
  breakdown — read the project's retrospective file and apply every open
  Continue/Stop item as guidelines for the coming work.
- **Plan end** — When a piece of work is done and verified, before you report
  completion, record one retrospective entry.

## 2. Consent gate (always first)

The first time you reach a plan-start or plan-end moment in a project with no
retrospective file, ask the user once:

> Want me to keep a retrospective record for this project? (what went well /
> what to continue / what to stop, applied to future plans)

- **Yes** → create the file (see §3) with a `# Retrospectives` heading, then
  record the entry.
- **No, or no answer** → create the file with this line as its entire first
  line: `<!-- plan-retrospectives: opted out YYYY-MM-DD -->` (today's date).
  Never ask again in this project. Never record in it.
- **File already exists** → consent is already given or already declined:
  marker present → do nothing, ever; entries in this ritual's format →
  proceed silently. Neither marker nor entries → ask the question above
  before your first write, then treat the answer as above.

Never ask twice. Silence is respected permanently.

## 3. File location

- Default: `.retro.md` at the project root.
- Exception: if `docs/superpowers/retrospectives.md` already exists, use it
  instead. Never create a second data file in a project that has one.
- When writing to an existing file, use this ritual's template for new
  entries and never modify existing entries.

## 4. Injection rule

At plan start, after reading the file, apply each open Continue/Stop item as
a guideline for the coming work. Name the items you are applying. If the file
has no open items, move on without comment. Open items are the bullets in the
main-list entries the rotation rule keeps (Archive is reference only).

## 5. Recording rule

At plan end, append **one** entry at the top of the main list, newest first,
using exactly this shape. If the newest entry already matches today's date
and this work's slug, update it in place instead of adding a second entry:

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
the highest existing plan number in the file plus 1.

## 6. Rotation rule

Keep the **3** newest entries in the main list. Move older ones under an
`## Archive` heading at the bottom of the same file. Never delete entries.

## 7. Advisory note (non-normative)

If a planning framework or skill is present (for example a structured
planning skill), inject before invoking it, and record as the plan's final
task, committed alongside the plan's own work.
