maintenance count=1 superpowers count=1 codex count=1 claude count=1 opening count=1 # plan-retrospectives

An opt-in retrospective ritual for AI coding agents. Before opening the pull
request for a branch, the agent records what went well, what to keep doing, and
what to stop doing, analyses the record, and asks for one batched approval.
Lessons that cross the threshold are promoted into repo-local rules, skills,
agents, commands, or config entries. The record is one markdown file in your
project; the ritual is
markdown files here — no code, no dependencies, no build step. Install is
copy one file into your agent's instructions location.

Works with or without a planning framework (superpowers, or none).

## How opt-in works

Nothing here is forced, at three levels:

1. **Installing the adapter is the decision.** No adapter installed → nothing
   retro-related ever happens.
2. **Each project consents individually.** Even with an adapter installed,
   the agent asks once per project: *"Want me to keep a retrospective record
   for this project?"* — Yes → it creates `.retro.md` and starts the ritual.
   No (or no answer) → it marks the choice in the same file (`<!-- 
   plan-retrospectives: opted out … -->`) and never asks again, never records.
3. **Commit it or keep it personal.** A per-project install is committed, so
   teammates and CI get the same ritual; a global install is yours alone.
4. **Re-enabling is possible.** Removing the opted-out marker line (or
   deleting `.retro.md`) resets the gate, so the agent asks again.

## Quick install table

Verified 2026-11-24 against the sources in
[`docs/research/agent-instructions-2026-11-24.md`](docs/research/agent-instructions-2026-11-24.md).

| Agent | Adapter file | Global destination | Per-project destination |
|---|---|---|---|
| Claude Code | `adapters/SKILL.md` | `~/.claude/skills/plan-retrospectives/SKILL.md` | `.claude/skills/plan-retrospectives/SKILL.md` |
| OpenCode | `adapters/SKILL.md` | `~/.config/opencode/skills/plan-retrospectives/SKILL.md` | `.opencode/skills/plan-retrospectives/SKILL.md` |
| Codex CLI | `adapters/AGENTS-MD-snippet.md` | append to `~/.codex/AGENTS.md` | append to `AGENTS.md` at repo root |
| GitHub Copilot | `adapters/copilot-instructions.md` | append to `~/.copilot/copilot-instructions.md` | append to `.github/copilot-instructions.md` |
| Cursor | `adapters/cursor-rule.mdc` | User Rules in settings (no file-based global) | `.cursor/rules/plan-retrospectives.mdc` |
| Antigravity | `adapters/AGENTS-MD-snippet.md` | append to `~/.gemini/AGENTS.md` | append to `AGENTS.md` at repo root |
| Gemini CLI | `adapters/AGENTS-MD-snippet.md` | append to `~/.gemini/GEMINI.md` | append to `GEMINI.md` at repo root |
| Windsurf | `adapters/windsurf-rules.md` | not installable verbatim: the global file is capped at 6,000 chars | `.devin/rules/*.md` or `.windsurf/rules/*.md`, 12,000 chars per file - the body is 19780 chars, so it must be split (see Windsurf install notes) |
| Cline | `adapters/cline-rules.md` | `~/Documents/Cline/Rules/plan-retrospectives.md` (Windows: `Documents\Cline\Rules\`) | `.clinerules/plan-retrospectives.md` |

## Per-agent install

### Claude Code

1. Global (all your projects): copy `adapters/SKILL.md` to
   `~/.claude/skills/plan-retrospectives/SKILL.md`.
2. Per-project (committed, shared with the team): copy it to
   `.claude/skills/plan-retrospectives/SKILL.md` and commit.
3. From then on, the skill's description routes it: when a branch's verified
   work is about to open a pull request, Claude records the branch's entry,
   analyses the evidence into standing lessons, and asks for one batched
   approval.

### OpenCode

1. Global: copy `adapters/SKILL.md` to
   `~/.config/opencode/skills/plan-retrospectives/SKILL.md` (plural `skills`
   — the singular path is ignored).
2. Per-project: copy it to `.opencode/skills/plan-retrospectives/SKILL.md`
   and commit. OpenCode also reads `.claude/skills/` and `.agents/skills/`,
   so any of those locations work the same way.
3. Behavior is identical to Claude Code's (same skill format).

### Codex CLI

1. Global: paste the content of `adapters/AGENTS-MD-snippet.md` at the end of
   `~/.codex/AGENTS.md` (create the file if it does not exist). Note: if a
   global `~/.codex/AGENTS.override.md` exists, it takes precedence over the
   base file — paste there instead, or the ritual silently never loads.
2. Per-project: paste it at the end of `AGENTS.md` at the repo root and
   commit.
3. Codex reads AGENTS.md before every run, so the ritual is standing law:
   the agent records the branch's entry before the pull request is opened.

### GitHub Copilot

1. Global: paste the content of `adapters/copilot-instructions.md` at the end
   of `~/.copilot/copilot-instructions.md`.
2. Per-project (primary): paste it at the end of
   `.github/copilot-instructions.md` and commit.
3. Per-project (alternative): copy it to
   `.github/instructions/plan-retrospectives.instructions.md` and add an
   `applyTo` frontmatter value of `"**"` so it is always included.
4. Copilot also honors a repo-root `AGENTS.md`, so the AGENTS.md snippet is
   an equally valid per-project channel.

### Cursor

1. Per-project: copy `adapters/cursor-rule.mdc` to
   `.cursor/rules/plan-retrospectives.mdc` and commit. The file's
   `alwaysApply: true` frontmatter puts the ritual in every session.
2. Global: Cursor's official global channel is User Rules in settings
   (Customize → Rules); paste the adapter's body there. A file-based global
   `~/.cursor/rules/` is seen in the wild but not officially documented.
3. Cursor also reads a plain root `AGENTS.md` if you prefer that channel
   (use the AGENTS.md snippet).

### Antigravity

1. Global: paste the content of `adapters/AGENTS-MD-snippet.md` at the end of
   `~/.gemini/AGENTS.md` (or drop the file into
   `~/.gemini/config/rules/`).
2. Per-project: paste it at the end of `AGENTS.md` at the repo root and
   commit, or copy it to `.agents/rules/plan-retrospectives.md`.
3. Antigravity also supports the Agent Skills standard (SKILL.md) if you
   prefer skill-matched activation; the rules file is the simpler,
   always-on channel.

### Gemini CLI

1. Global: paste the content of `adapters/AGENTS-MD-snippet.md` at the end of
   `~/.gemini/GEMINI.md` (create the file if it does not exist).
2. Per-project: paste it at the end of `GEMINI.md` at the repo root and
   commit.
3. Gemini CLI concatenates the hierarchy into memory with every prompt, so
   the ritual is always in context. Run `/memory refresh` after installing.

### Windsurf

1. Per-project: the adapter body is 19780 characters, above Windsurf's
   documented 12,000-character limit for each workspace rule file, so it
   cannot be installed verbatim as one rule. Windsurf reads a root `AGENTS.md`
   as an always-on rule and documents no character cap for it, so the
   `adapters/AGENTS-MD-snippet.md` channel is the supported route;
   alternatively split this body across several `.devin/rules/*.md` files of
   at most 12,000 characters each. A split copy is not byte-identical to the
   canonical body, so it is an unsupported harness workaround, not an adapter
   install - byte-sync outranks harness capability.
2. The `.windsurf/rules/` fallback has the same 12,000-character per-file cap
   and the same limitation.
3. Global: `~/.codeium/windsurf/memories/global_rules.md` is capped at 6,000
   characters, so the ritual does not fit there either. Do not paste a trimmed
   copy: trimming breaks the byte-identical rule.

### Cline

1. Per-project: copy `adapters/cline-rules.md` to
   `.clinerules/plan-retrospectives.md` and commit (`.cline/rules/` works
   too).
2. Global: copy the file into `Documents\Cline\Rules\` on Windows or
   `~/Documents/Cline/Rules/` on macOS/Linux.
3. Cline appends enabled rule files to its system prompt, so the ritual is
   standing law for every task.

## Using it with superpowers

Nothing to configure. When a planning framework is present, the ritual anchors
to the branch: the entry is recorded, analysed and committed as the last commit
before the push, so it ships inside that branch's pull request. Skills that open
pull requests themselves (for example `finishing-a-development-branch`) run the
ritual first. Without a framework, the same branch-end trigger fires.

## The data file

One file per project: `.retro.md` at the root (or
`docs/superpowers/retrospectives.md` if the project already has one — the
ritual never creates a second file). Older entries and archived lessons live
in `docs/superpowers/retrospectives-archive.md` — the single deliberate
exception to the one-data-file convention. Newest entries first:

```markdown
# Retrospectives

## 2026-11-24 · Plan 3 · gateway-websocket

**Headline:** WebSocket layer landed without touching the existing HTTP handlers.

**Went well:**
- TDD loop caught the reconnect race before it shipped

**Continue:**
- Writing the failing integration test first

**Stop:**
- Editing the JDL by hand instead of regenerating

## 2026-11-20 · Plan 2 · ci-speed
…
```

- The agent keeps the **3** newest entries in the main list and moves older
  ones to `docs/superpowers/retrospectives-archive.md`; no `## Archive`
  section remains in the main file. Entries are never deleted. `Plan <n>` is
  numbered: highest existing plan number + 1.
- A file that **contains** the marker `<!-- plan-retrospectives: opted out
  YYYY-MM-DD -->` means the project declined: the agent never asks again and
  never records there. Removing the marker line resets the gate.

## Maintenance rule

[`retro.md`](retro.md) is the canonical ritual. Change it there first, then
propagate the text verbatim to every file in [`adapters/`](adapters/) — no
adapter may paraphrase, shorten, or extend it. The only adapter-specific text
is `adapters/SKILL.md`'s frontmatter (name and description, which is the
trigger mechanism for skill-matched agents) and each adapter's own top
heading line. Note: snippet/rule adapters keep the ritual's `##` heading
levels verbatim, so the block nests flat when appended into a larger file —
intentional; byte-sync outranks heading styling.

## License

MIT — see [LICENSE](LICENSE).
