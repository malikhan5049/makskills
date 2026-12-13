# makskills

Portable skills for AI coding tools — OpenCode, Claude Code, Codex, Copilot,
Cursor, Windsurf, Cline, Gemini and Antigravity.

Every skill lives in its own folder under `skills/`. `SKILL.md` is the only
hand-edited file; the files under `adapters/` are generated from it, so each
tool gets the same behaviour without anyone maintaining copies. Using a skill
needs no build step: clone the repository and copy the file or folder for your
tool.

## Catalog

| Skill | What it does | Tools |
|---|---|---|
| [`skills/plan-retrospectives/`](skills/plan-retrospectives/SKILL.md) | Opt-in branch-end retrospective: record what went well, what to continue and what to stop, analyse the record into standing lessons, and promote recurring ones into always-loaded repo config with human approval. | all tools below |
| [`skills/router-tune/`](skills/router-tune/SKILL.md) | Per-repository model-router tuning: read the live OpenCode catalog, build a preset under a stated price ceiling, activate it, and revert. Writes nothing outside the repository. | OpenCode |

## Install

Copy the file or folder named for your tool. `<name>` is the skill's folder
name (for example `plan-retrospectives`).

| Tool | Copy this | Global | Per-project |
|---|---|---|---|
| OpenCode | the whole `skills/<name>/` folder | `~/.config/opencode/skills/<name>/` | `.opencode/skills/<name>/` |
| Claude Code | the whole `skills/<name>/` folder | `~/.claude/skills/<name>/` | `.claude/skills/<name>/` |
| Antigravity | whole skill folder (Agent Skills), or `adapters/AGENTS-MD-snippet.md` | `~/.gemini/config/skills/<name>/` | `.agents/skills/<name>/`, or append to root `AGENTS.md` |
| Codex CLI | `adapters/AGENTS-MD-snippet.md` | append to `~/.codex/AGENTS.md` | append to root `AGENTS.md` |
| Gemini CLI | `adapters/GEMINI-MD-snippet.md` | append to `~/.gemini/GEMINI.md` | append to root `GEMINI.md` |
| GitHub Copilot | `adapters/copilot-instructions.md` | append to `~/.copilot/copilot-instructions.md` | append to `.github/copilot-instructions.md` |
| Cursor | `adapters/cursor-rule.mdc` | User Rules in settings (no file) | `.cursor/rules/<name>.mdc` |
| Windsurf | `adapters/windsurf-rules.md` | not installable above 6,000 characters | `.devin/rules/<name>.md` or `.windsurf/rules/<name>.md` |
| Cline | `adapters/cline-rules.md` | `~/Documents/Cline/Rules/<name>.md` | `.clinerules/<name>.md` |

Notes that make installs fail silently if missed:

- OpenCode's directory is plural `skills/`; a singular `skill/` is ignored.
- Codex honours `~/.codex/AGENTS.override.md` over `AGENTS.md` when both exist.
- Gemini CLI concatenates `GEMINI.md` into memory; run `/memory refresh` after
  editing it.
- Cursor ignores plain `.md` files in `.cursor/rules/`; the file must be `.mdc`.
- Windsurf caps global rules at 6,000 characters and workspace rules at 12,000.
  `plan-retrospectives` is roughly 19,800 characters, so split it across rule
  files or use a tool without the cap.

## Adding a skill

Read [CONTRIBUTING.md](CONTRIBUTING.md). In short: create
`skills/<name>/SKILL.md`, run `node scripts/build-adapters.mjs`, and add a row
to the catalog above.

## License

MIT — see [LICENSE](LICENSE).
