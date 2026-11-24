# plan-retrospectives — design

**Date:** 2026-11-24 · **Status:** approved (conversation, this date)

## Intent and why

A retrospective ritual for AI coding agents, extracted from a bespoke
implementation in supportfolio and made portable. The agent records, at the end
of every plan, what went well / what to continue / what to stop — and at the
start of every major plan, injects those lessons as guidelines. The user wants
it to work like a plugin: installable in any project, with any major agent, and
strictly opt-in — never forced on a user or project.

## Goals

- One canonical, agent-neutral instruction set (`retro.md`).
- Thin per-agent adapters; README with install/use instructions per agent.
- Opt-in at three levels: install the skill; per-project consent (asked once,
  declined = never asked again); optionally commit the adapter per project.
- Data lives in one markdown file per project (`.retro.md`, newest first,
  ~3 hot entries), or an existing retro layout if the project has one.
- No dependencies: the plugin is markdown files, install = copy one file.

## Non-goals

- No npm tooling, CI validation, or action register (RA/RP IDs) from
  supportfolio's version — the agent enforces format by following the template.
- No hooks, daemons, or automation beyond the agent's own instruction channels.
- Not a superpowers fork or dependency.

## Anti-goals (failure modes)

- The ritual firing in a project that never consented.
- Adapters drifting from the canonical ritual (hence thin pointers only).
- Hardcoding supportfolio paths or content into the generic plugin.

## Constraint

The ritual's trigger reliability depends on each agent's instruction mechanism
(skills fire on matching descriptions; instructions files are always in
context). Adapters must use the mechanism the agent actually supports today —
paths and mechanisms verified during implementation, not from memory.

## Framework-agnostic triggering (added 2026-11-24)

The two trigger moments are defined by the ritual itself, not borrowed from a
planning framework:

- **Plan start** = the agent is about to design, plan, or build anything more
  than trivial. The ritual: before producing any design or task breakdown,
  read the retro file and apply its open continue/stop items.
- **Plan end** = the work is done and verified. The ritual: record one entry.

Skill-based agents (Claude Code, OpenCode) reach these moments via the skill
description ("use when starting or finishing any multi-step build/design
work"); always-in-context agents (Copilot, Cursor, Windsurf, Cline,
AGENTS.md-family) carry the ritual as standing instructions. Superpowers is
an anchor, not a dependency: an advisory note says "if a planning skill is
present, inject before invoking it".

## Adapter refinement (2026-11-24, during planning)

Adapters are **self-contained**: the ritual is inlined verbatim in each
adapter, so install remains copy-one-file (a thin pointer would break that for
instructions-file agents and risk broken references for skill folders).
`retro.md` stays the canonical source; the README carries a maintenance rule —
change the ritual in `retro.md` first, then propagate verbatim to every
adapter — and the plan includes a verbatim-sync check across adapters.

## Approaches considered

1. **Installable npm package** (supportfolio-style tools + init CLI). Rejected:
   the ritual is agent work, not project tooling; the project has nothing to
   run.
2. **Copy-paste template per project.** Rejected: forks drift, fixes don't
   propagate — the opposite of "install anywhere".
3. **Single-agent skill only.** Rejected: user wants all major agents.
4. **Chosen: canonical ritual + per-agent adapters.** One source of truth,
   copy-one-file installs, works everywhere, zero dependencies.

## The ritual (what retro.md specifies)

- **Plan start:** read the project's retro file; apply standing continue/stop
  items to the new plan.
- **Plan end:** ask the three questions, append one terse entry at the top,
  trim to the 3 newest entries, commit alongside the plan's work.
- **Consent gate:** first time in a project with no retro file, ask once:
  keep a retrospective record? Yes → create `.retro.md`. No → record the
  choice in a disabled marker, never ask again.
- **Entry template:** heading `## YYYY-MM-DD · Plan <n|Ad-hoc> · <slug>`,
  headline, three sections (went well / continue / stop), each item one bullet.

## Repo layout

```
plan-retrospectives/
├── README.md                     install + use, per agent
├── retro.md                      canonical ritual
├── adapters/
│   ├── SKILL.md                  Claude Code, OpenCode, skill-based agents
│   ├── AGENTS-MD-snippet.md      Codex, Gemini CLI, Antigravity, Jules, OpenCode
│   ├── copilot-instructions.md   GitHub Copilot
│   ├── cursor-rule.mdc           Cursor
│   ├── windsurf-rules.md         Windsurf
│   └── cline-rules.md            Cline
├── docs/specs/                   this document
└── LICENSE
```

## Agents in README v1

Claude Code, OpenCode, Codex CLI, GitHub Copilot, Cursor, Antigravity,
Gemini CLI, Windsurf, Cline. Verify each agent's current instructions
mechanism and exact destination paths during implementation (web search).

## Left to the builder

- Exact frontmatter/format required by each agent's adapter.
- Current destination paths per agent (verify at build time).
- Final repo metadata (license choice, badge-less plain README).
- Wording polish of the ritual and consent question.
