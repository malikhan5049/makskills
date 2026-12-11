# Agent instruction mechanisms — verified 2026-11-24

Facts table for the README (Task 6) and adapter formats (Tasks 3–5). Every row
was verified against the cited source on 2026-11-24. Anything not pinned by an
official source is marked UNCERTAIN with what Task 6 must double-check.

## Facts table

| Agent | Mechanism type | Global install path | Per-project install path | Adapter |
|---|---|---|---|---|
| Claude Code | skill-matched | `~/.claude/skills/plan-retrospectives/SKILL.md` | `.claude/skills/plan-retrospectives/SKILL.md` | `SKILL.md` |
| OpenCode | skill-matched | `~/.config/opencode/skills/plan-retrospectives/SKILL.md` | `.opencode/skills/plan-retrospectives/SKILL.md` | `SKILL.md` |
| Codex CLI | always-in-context | `~/.codex/AGENTS.md` (append) | `AGENTS.md` at repo root (append) | `AGENTS-MD-snippet.md` |
| GitHub Copilot | always-in-context | `~/.copilot/copilot-instructions.md` (append) | `.github/copilot-instructions.md` (append); alternative: `.github/instructions/plan-retrospectives.instructions.md` | `copilot-instructions.md` |
| Cursor | always-in-context (project); global = settings UI | UNCERTAIN — official global mechanism is User Rules in settings, not a file; `~/.cursor/rules/*.mdc` seen in the wild but not confirmed by official docs | `.cursor/rules/plan-retrospectives.mdc` | `cursor-rule.mdc` |
| Antigravity | always-in-context | `~/.gemini/config/rules/plan-retrospectives.md`, or append to `~/.gemini/AGENTS.md` | `AGENTS.md` at repo root (append), or `.agents/rules/plan-retrospectives.md` | `AGENTS-MD-snippet.md` |
| Gemini CLI | always-in-context | `~/.gemini/GEMINI.md` (append) | `GEMINI.md` at repo root (append) | `AGENTS-MD-snippet.md` |
| Windsurf | always-in-context | `~/.codeium/windsurf/memories/global_rules.md` (append; 6,000-char limit) | `.windsurf/rules/plan-retrospectives.md` — UNCERTAIN: current Windsurf/Devin docs prefer `.devin/rules/*.md` for new setups; `.windsurf/rules/` remains a documented fallback | `windsurf-rules.md` |
| Cline | always-in-context | `~/Documents/Cline/Rules/plan-retrospectives.md` (Windows: `Documents\Cline\Rules\`) | `.clinerules/plan-retrospectives.md` (or `.cline/rules/`) | `cline-rules.md` |

## Sources

- Claude Code: <https://code.claude.com/docs/en/skills> — personal
  `~/.claude/skills//SKILL.md`, project `.claude/skills//SKILL.md`;
  description routes activation.
- OpenCode: <https://opencode.ai/docs/skills> — global
  `~/.config/opencode/skills` (note: plural; `skill` singular is ignored per
  github.com/anomalyco/opencode/issues/8054), project `.opencode/skills`;
  also reads `.claude/skills` and `.agents/skills` for compatibility.
- Codex CLI: <https://learn.chatgpt.com/docs/agent-configuration/agents-md>
  and <https://developers.openai.com/cookbook/examples/gpt-5/codex_prompting_guide>
  — global `~/.codex/AGENTS.md` (with `AGENTS.override.md` precedence),
  project root and nested AGENTS.md, injected before each run.
- GitHub Copilot: <https://docs.github.com/copilot/customizing-copilot/adding-repository-custom-instructions-for-github-copilot>
  and <https://code.visualstudio.com/docs/agent-customization/custom-instructions>
  — repo `.github/copilot-instructions.md`; modular
  `.github/instructions/*.instructions.md` (requires frontmatter, normally
  `applyTo`); user-level `~/.copilot/copilot-instructions.md` and
  `~/.copilot/instructions/*.instructions.md`; AGENTS.md also supported.
- Cursor: <https://cursor.com/docs/rules> — project `.cursor/rules/*.mdc`
  with frontmatter `description` / `globs` / `alwaysApply`; plain `.md` in
  that directory is ignored; AGENTS.md read as plain markdown. Known bug
  (fixed in 3.2 per forum) where `alwaysApply: true` rules were
  agent-requestable instead of injected.
- Antigravity: <https://antigravity.google/docs/rules> — workspace
  `AGENTS.md` / `GEMINI.md` / `.agents/rules/*.md` (legacy `.agent/rules/`);
  global `~/.gemini/AGENTS.md`, `~/.gemini/GEMINI.md`,
  `~/.gemini/config/AGENTS.md`, `~/.gemini/config/rules/*.md`. Skills
  standard also supported (<https://antigravity.google/docs/skills>).
- Gemini CLI: <https://geminicli.com/docs/cli/gemini-md> — global
  `~/.gemini/GEMINI.md`, project root and nested GEMINI.md, concatenated
  into "memory" sent with every prompt.
- Windsurf: <https://docs.devin.ai/desktop/devin-local/customizations> and
  community guides — workspace rule files with `trigger` frontmatter
  (modes: Always On, Model Decision, Glob, Manual); current docs prefer
  `.devin/rules/*.md`, `.windsurf/rules/*.md` is a documented fallback;
  global `~/.codeium/windsurf/memories/global_rules.md` (always on, 6,000-char
  limit; workspace files capped at 12,000 chars).
- Cline: <https://docs.cline.bot/customization/cline-rules> — workspace
  `.clinerules/` or `.cline/rules/`; global system Rules directory
  (`Documents\Cline\Rules` on Windows, `~/Documents/Cline/Rules` on
  macOS/Linux); rule file content is appended to the system prompt.

## Adapter mapping decision

Each agent maps to exactly one adapter (Task 1 Step 4):

- **`SKILL.md`** → Claude Code, OpenCode. Both are skill-matched: the
  description routes activation, so the trigger travels in the description.
- **`AGENTS-MD-snippet.md`** → Codex CLI, Antigravity, Gemini CLI. All three
  load a root-level instruction file (AGENTS.md / GEMINI.md) that is always
  in context. Antigravity also reads GEMINI.md and supports skills; the
  always-in-context rules file is the simpler, mechanism-guaranteed channel.
- **`copilot-instructions.md`** → GitHub Copilot (dedicated instructions
  format; AGENTS.md is a supported alternative).
- **`cursor-rule.mdc`** → Cursor (frontmatter required for `.cursor/rules/`).
- **`windsurf-rules.md`** → Windsurf (rule file with `trigger` frontmatter).
- **`cline-rules.md`** → Cline (rule file; content appended to system prompt).

No agent required a new adapter file beyond the plan's list.

## Notes and observations for Task 6

1. **Cross-agent standard:** OpenCode (officially) and reportedly Codex and
   Cursor read `.agents/skills/` — the Agent Skills open standard. Not relied
   on for any install path here; worth a "tip" line in the README only.
2. **Copilot `.instructions.md` files need `applyTo` frontmatter** to be
   included; a repo-wide instruction belongs in `.github/copilot-instructions.md`.
   Task 6 should present `copilot-instructions.md` (append) as primary and the
   dedicated file (with `applyTo: "**"`) as the alternative — verify the
   no-glob/always-include behavior of an `instructions.md` without `applyTo`
   before recommending it.
3. **Windsurf character limits:** global rules file capped at 6,000 chars,
   workspace rule files at 12,000 — the ritual text must stay under 6,000
   chars for a global Windsurf install. Task 6 should note this.
4. **Cursor global:** official global channel is User Rules (settings UI);
   a file-based global install (`~/.cursor/rules/`) is unconfirmed. Task 6
   should recommend project-level `.cursor/rules/*.mdc` and mention the
   settings UI for global.
5. **Windsurf primary directory:** current Devin-era docs prefer
   `.devin/rules/`; `.windsurf/rules/` remains documented and legacy
   `.windsurfrules` still loads. Task 6 presents `.windsurf/rules/` as
   primary (the product is Windsurf) with the `.devin/rules/` alternative
   noted; double-check before publishing.
