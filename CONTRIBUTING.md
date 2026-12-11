# Contributing

## The rule that matters

`skills/<name>/SKILL.md` is the single source of truth for a skill. Everything
in `skills/<name>/adapters/` is generated from it. **Never edit a generated
adapter by hand** — change `SKILL.md` and run the generator. Byte-sync of the
body is the whole point.

## Canonical format

```
skills/<name>/SKILL.md
```

```markdown
---
name: <name>
description: Use when <when an agent should load this>.
---

# <Title>

<body>
```

Requirements, enforced by `node scripts/build-adapters.mjs --check`:

- The folder name equals `name`, lowercase with hyphens (`my-skill`).
- `description` is one sentence, starts with "Use when", and contains no colon
  followed by a space (it would break the YAML frontmatter).
- Exactly one `# ` heading, immediately after the frontmatter.
- Only `name` and `description` are portable; tool-specific settings belong in
  generated wrappers, not in `SKILL.md`.
- Body text is tool-neutral: no harness names in behaviour rules.

Supporting files (fixtures, references) may sit next to `SKILL.md`. They are
copied with the skill; only `adapters/` is generated.

## Generate adapters

```powershell
node scripts/build-adapters.mjs          # write all adapters
node scripts/build-adapters.mjs --check  # validate + report drift; exits 1
```

The generator writes these six files per skill:

- `AGENTS-MD-snippet.md` — Codex, Antigravity and other `AGENTS.md` readers
- `GEMINI-MD-snippet.md` — Gemini CLI and Antigravity's `GEMINI.md`
- `copilot-instructions.md` — GitHub Copilot
- `cursor-rule.mdc` — Cursor
- `windsurf-rules.md` — Windsurf
- `cline-rules.md` — Cline

Commit the generated files: consumers must get them from a plain clone.
Do not add other files to `adapters/` — `--check` reports any file outside the
generated set as `unexpected:` and fails.

## Tests

```powershell
node --test scripts/lib/skill.test.mjs scripts/lib/adapters.test.mjs scripts/lib/docs.test.mjs scripts/build-adapters.test.mjs
```

## Adding a skill

1. `mkdir skills/<name>` and write `SKILL.md` in the canonical format.
2. Run `node scripts/build-adapters.mjs`.
3. Add a catalog row and an install note if the skill needs one to `README.md`.
4. Run the tests and `node scripts/build-adapters.mjs --check`.
5. Commit `SKILL.md` and `adapters/` together.

## Naming and compatibility

- Folder names are permanent once published: install paths point at them.
- `description` is the routing mechanism for skill-aware tools. Write it for
  the moment an agent should load the skill, not as a summary.
- Changing behaviour means changing `SKILL.md`, regenerating, and verifying;
  never patching an adapter to fix a skill.
