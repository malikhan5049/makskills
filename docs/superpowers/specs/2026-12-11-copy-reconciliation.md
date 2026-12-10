# Copy reconciliation - per-branch retro flow

Date: 2026-12-11

Plan: `docs/superpowers/plans/2026-12-11-per-branch-retro-flow.md`

## Sources

- Origin project body: `adapters/SKILL.md` - 274 lines (`V:\Dev\Projects\plan-retrospectives`).
- Adopting repo installed copy: `.opencode/skills/plan-retrospectives/SKILL.md` - 333 lines (`V:\Dev\Projects\myportfoliov2.worktrees\fix\docker-compose-runtime`).

Verdict: **canonicalise on B's richer body**, keep A's Portability wording.

## Reconciliation table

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

## Canonical body

`retro.md` is the canonical body, per `README.md` `## Maintenance rule`. Tasks 2-5 change it first; Task 6 propagates it verbatim to every adapter.

## Evidence that the installed copy is not repo-specific

`Select-String -Path "$B\.opencode\skills\plan-retrospectives\SKILL.md" -Pattern 'myportfolio|jhipster|gateway|blog|store|orders|payments'` produced no output.
