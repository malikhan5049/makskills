# makskills Repository Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn `V:\Dev\Projects\makskills` into a public, tool-agnostic skills repository with one canonical `SKILL.md` per skill, generated per-harness adapters, and `plan-retrospectives` imported with history.

**Architecture:** Each skill lives in `skills/<name>/`; `SKILL.md` (frontmatter + title + body) is the only hand-edited source. A dependency-free Node script validates canonical format and renders six committed adapter files per skill. A `--check` mode detects drift. README documents the catalog and verified install paths.

**Tech Stack:** Git, Node ≥18 ESM (built-ins only, `node:test`), Markdown.

**Spec:** `docs/superpowers/specs/2026-12-11-makskills-repo-design.md`

## Global Constraints

- Node ≥18; scripts are ESM `.mjs`; no npm dependencies, no package manifest.
- Consumers need no tooling: `git clone` + file copy must be enough.
- `adapters/` is generated, committed, never hand-edited.
- Portable frontmatter is exactly `name` and `description`; `description` starts with "Use when".
- Adapter bodies match the canonical body (LF-normalised) except the snippet H1 replacement.
- Skill folder names are permanent once published.
- MIT license, holder "makskills contributors".
- All paths in scripts use `node:path`; the repo must work on Windows and POSIX.

## Review Focus

1. **CRLF or BOM in `SKILL.md`** — a reasonable user edits on Windows; parsing must still find frontmatter and produce adapters with consistent line endings (test in Task 3).
2. **Stale adapters after editing `SKILL.md`** — the user forgets to regenerate; `--check` must name the drifted file and fail (test in Task 4).
3. **Description that does not start with "Use when"** — skill-aware harnesses route on it; validation must reject it with a clear message (test in Task 3).
4. **A second H1 inside the body** — snippet generation would strip the wrong heading; validation must reject more than one `# ` line (test in Task 3).
5. **Appending a snippet twice into AGENTS.md** — the generated snippet must contain exactly one `## <Title>` line and zero `# ` H1 lines, so duplicates are visible (test in Task 4).

---

### Task 1: Scaffold the repository and import `plan-retrospectives` with history

**Files:**
- Create: `.gitignore`
- Create: `LICENSE`
- Create: `README.md` (stub, replaced in Task 6)
- Create: `CONTRIBUTING.md` (stub, replaced in Task 6)
- Import: `skills/plan-retrospectives/` via `git subtree`

**Interfaces:**
- Consumes: existing repo at `V:\Dev\Projects\plan-retrospectives`.
- Produces: a git repository whose history includes the imported skill's commits; `skills/plan-retrospectives/retro.md` present.

- [ ] **Step 1: Initialise the repository and base files**

```powershell
git init
```

Write `.gitignore`:

```
Thumbs.db
.DS_Store
node_modules/
```

Write `LICENSE` beginning exactly:

```
MIT License

Copyright (c) 2026 makskills contributors
```

Write a one-paragraph `README.md` ("Portable skills for AI coding tools") and a one-paragraph `CONTRIBUTING.md` ("Skills are canonical `SKILL.md` files; adapters are generated."). Both are replaced in Task 6.

- [ ] **Step 2: Verify the source repo's branch**

Run: `git -C V:/Dev/Projects/plan-retrospectives rev-parse --abbrev-ref HEAD`
Expected: a branch name, typically `main` or `master`. Use it as `<branch>` below.

- [ ] **Step 3: Commit the scaffold, then import with history**

```powershell
git add .gitignore LICENSE README.md CONTRIBUTING.md docs
git commit -m "chore: scaffold makskills repository"
git subtree add --prefix=skills/plan-retrospectives V:/Dev/Projects/plan-retrospectives <branch>
```

- [ ] **Step 4: Verify history and files arrived**

Run: `git log --oneline -- skills/plan-retrospectives/retro.md`
Expected: at least five commits from the imported repository, not just the subtree commit.

Run: `git ls-files skills/plan-retrospectives`
Expected: includes `retro.md`, `adapters/SKILL.md`, `fixtures/retro-analysis-fixture.md`, and files under `docs/`.

- [ ] **Step 5: Commit (only if subtree left the tree dirty)**

Run: `git status --short`
Expected: clean. If not, `git add -A && git commit -m "chore: import plan-retrospectives with history"`.

---

### Task 2: Canonicalise `plan-retrospectives`

**Files:**
- Create: `skills/plan-retrospectives/SKILL.md`
- Delete: `skills/plan-retrospectives/retro.md`
- Delete: `skills/plan-retrospectives/adapters/`
- Delete: `skills/plan-retrospectives/README.md`, `LICENSE`, `.gitignore`
- Keep: `skills/plan-retrospectives/fixtures/`, `skills/plan-retrospectives/docs/`

**Interfaces:**
- Consumes: `retro.md` (canonical body) and the old `adapters/SKILL.md` (frontmatter).
- Produces: `skills/plan-retrospectives/SKILL.md` with `name: plan-retrospectives`, the old description, `# Plan retrospectives`, then the `retro.md` body starting at its third line.

- [ ] **Step 1: Build the canonical file**

`retro.md` line 1 is its H1, line 2 is blank, line 3 begins the body. Copy the frontmatter block and description from `adapters/SKILL.md:1-4`, then the H1 `# Plan retrospectives`, a blank line, then `retro.md` from line 3 to the end. Do not reflow or edit any body text.

- [ ] **Step 2: Verify the body is byte-identical**

Run:

```powershell
$skillBody = ((Get-Content skills/plan-retrospectives/SKILL.md -Raw) -split "(?m)^# Plan retrospectives\r?\n\r?\n", 2)[1]
$retroBody = ((Get-Content skills/plan-retrospectives/retro.md -Raw) -split "(?m)^# .*\r?\n\r?\n", 2)[1]
if ($skillBody -ne $retroBody) { throw "body mismatch" }
```

Expected: no exception.

- [ ] **Step 3: Remove superseded files and repoint links**

```powershell
git rm -r skills/plan-retrospectives/adapters
git rm skills/plan-retrospectives/retro.md skills/plan-retrospectives/README.md skills/plan-retrospectives/LICENSE skills/plan-retrospectives/.gitignore
```

In `skills/plan-retrospectives/docs/**`, replace links `retro.md` → `SKILL.md` and `../retro.md` → `../SKILL.md`; leave the data-file name `.retro.md` untouched.

- [ ] **Step 4: Verify frontmatter and single H1**

Run: `Select-String -Path skills/plan-retrospectives/SKILL.md -Pattern '^# '`
Expected: exactly one match, `# Plan retrospectives`.

Run: `Get-Content skills/plan-retrospectives/SKILL.md -TotalCount 6`
Expected: `---`, `name: plan-retrospectives`, `description: Use when …`, `---`, blank, `# Plan retrospectives`.

- [ ] **Step 5: Commit**

```powershell
git add -A skills/plan-retrospectives
git commit -m "refactor: make plan-retrospectives a canonical SKILL.md skill"
```

---

### Task 3: Skill parsing and validation library

**Files:**
- Create: `scripts/lib/skill.mjs`
- Test: `scripts/lib/skill.test.mjs`

**Interfaces:**
- Produces (used by Tasks 4–5):
  - `parseSkillFile(text: string): { frontmatter: { name: string, description: string }, title: string, body: string }` — `body` is everything after the H1 and its following blank line, with line endings normalised to LF and the trailing newline preserved; `title` is the H1 text without `# `.
  - `validateSkill({ dirName: string, frontmatter: { name: string, description: string }, title: string, body: string }): string[]` — empty array means valid; each entry is a human-readable error naming the offending value.

- [ ] **Step 1: Write the failing tests**

Create `scripts/lib/skill.test.mjs` importing `parseSkillFile` and `validateSkill` from `./skill.mjs`, with `node:test`/`node:assert/strict`:

```js
const valid = `---\nname: demo\ndescription: Use when testing the parser.\n---\n\n# Demo\n\nBody line.\n`;
test('parses name, description, title, body', () => {
  const s = parseSkillFile(valid);
  assert.equal(s.frontmatter.name, 'demo');
  assert.equal(s.frontmatter.description, 'Use when testing the parser.');
  assert.equal(s.title, 'Demo');
  assert.equal(s.body, 'Body line.\n');
});
test('parses CRLF and a UTF-8 BOM', () => { /* same file with \r\n and leading \uFEFF; expect the same four values and body normalised to \n */ });
test('rejects folder/name mismatch', () => { /* validateSkill with dirName 'other' -> one error mentioning "name" */ });
test('rejects a description not starting "Use when"', () => { /* -> error mentioning "Use when" */ });
test('rejects a description containing ": "', () => { /* -> error mentioning "colon" */ });
test('rejects a missing or multiple H1', () => { /* body with "# Extra" -> error mentioning "H1" */ });
test('rejects missing frontmatter', () => { /* parseSkillFile('# Demo\n') throws /cannot find frontmatter/ */ });
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test scripts/lib/skill.test.mjs`
Expected: FAIL, `Cannot find module ... skill.mjs`.

- [ ] **Step 3: Implement the parser and validator**

In `scripts/lib/skill.mjs`, export `parseSkillFile` and `validateSkill`. Split on the first `---` block only; strip a leading BOM; normalise nothing else. Throw `new Error('cannot find frontmatter')` when absent. Validation messages must contain: `name`, `Use when`, `colon`, or `H1` as the tests expect, and must not throw on invalid input.

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test scripts/lib/skill.test.mjs`
Expected: PASS, all tests.

- [ ] **Step 5: Commit**

```powershell
git add scripts/lib/skill.mjs scripts/lib/skill.test.mjs
git commit -m "feat: parse and validate canonical SKILL.md files"
```

---

### Task 4: Adapter rendering and drift detection

**Files:**
- Create: `scripts/lib/adapters.mjs`
- Test: `scripts/lib/adapters.test.mjs`

**Interfaces:**
- Consumes: `parseSkillFile`, `validateSkill` from `./skill.mjs`.
- Produces (used by Tasks 5–6):
  - `ADAPTER_FILES: string[]` — exactly `['AGENTS-MD-snippet.md','GEMINI-MD-snippet.md','copilot-instructions.md','cursor-rule.mdc','windsurf-rules.md','cline-rules.md']`.
  - `renderAdapters(skill: { name, description, title, body }): Record<string, string>` — keys are `ADAPTER_FILES`; values are complete file contents ending in one `\n`.
  - `checkAdapters(skillsDir: string): { invalid: Array<{ dir: string, errors: string[] }>, drifted: string[] }` — `drifted` holds paths like `skills/x/adapters/cursor-rule.mdc`.
  - `writeAdapters(skillsDir: string): string[]` — writes all files, returns written paths.

- [ ] **Step 1: Write the failing tests**

`scripts/lib/adapters.test.mjs` with `node:test`, `node:assert/strict`, `node:fs`, `node:os`, `node:path`:

```js
const skill = { name: 'demo', description: 'Use when testing adapters.', title: 'Demo', body: 'Body line.\n' };
test('snippet adapters start with one ## Title and no H1', () => {
  for (const f of ['AGENTS-MD-snippet.md', 'GEMINI-MD-snippet.md', 'copilot-instructions.md']) {
    const text = renderAdapters(skill)[f];
    assert.ok(text.startsWith('## Demo\n\nBody line.\n'));
    assert.equal(text.match(/^## /gm).length, 1);
    assert.equal(text.match(/^# /gm), null);
  }
});
test('cursor adapter has frontmatter with alwaysApply and keeps the H1', () => { /* expect "---\ndescription: Use when testing adapters.\nalwaysApply: true\n---\n\n# Demo\n\nBody line.\n" */ });
test('windsurf adapter uses trigger: always_on', () => { /* expect trigger frontmatter then "# Demo" body */ });
test('cline adapter is title plus body only', () => { /* exact string */ });
test('checkAdapters reports missing, drifted, and invalid', () => { /* mkdtemp skills/demo/SKILL.md; no adapters -> 6 drifted; writeAdapters -> none drifted; append bytes -> that file drifted; rename name -> invalid mentions name */ });
test('writeAdapters is idempotent', () => { /* second run returns same paths and bytes unchanged */ });
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test scripts/lib/adapters.test.mjs`
Expected: FAIL, `Cannot find module ... adapters.mjs`.

- [ ] **Step 3: Implement rendering and checks**

In `scripts/lib/adapters.mjs`, define the six templates exactly: snippets `## ${title}\n\n${body}`; cursor `---\ndescription: ${description}\nalwaysApply: true\n---\n\n# ${title}\n\n${body}`; windsurf `---\ntrigger: always_on\n---\n\n# ${title}\n\n${body}`; cline `# ${title}\n\n${body}`. Use `fs.readdirSync(dir, { withFileTypes: true })` for skill directories and `path.join` for all paths. Read files as UTF-8; compare generated bytes with on-disk bytes for `checkAdapters`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test scripts/lib/adapters.test.mjs`
Expected: PASS, all tests.

- [ ] **Step 5: Commit**

```powershell
git add scripts/lib/adapters.mjs scripts/lib/adapters.test.mjs
git commit -m "feat: render per-harness adapters and detect drift"
```

---

### Task 5: Generator CLI and adapters for `plan-retrospectives`

**Files:**
- Create: `scripts/build-adapters.mjs`
- Create: `skills/plan-retrospectives/adapters/*.md|.mdc` (generated)

**Interfaces:**
- Consumes: `checkAdapters`, `writeAdapters` from `./lib/adapters.mjs`.
- Produces: `node scripts/build-adapters.mjs` writes adapters and prints `wrote <n> files`; `node scripts/build-adapters.mjs --check` prints drift/validation errors and exits 1, or `ok: <n> skills, <n> adapters` and exits 0.

- [ ] **Step 1: Implement the CLI**

Parse `process.argv` for `--check`. Resolve `skillsDir = path.join(process.cwd(), 'skills')`. In check mode print each invalid skill with its errors and each drifted path, then `process.exitCode = 1` when any exist; otherwise print `ok: N skills, M adapters`. In write mode print `wrote M files`.

- [ ] **Step 2: Verify the CLI fails before generation**

Run: `node scripts/build-adapters.mjs --check`
Expected: exit 1, listing six missing adapter files under `skills/plan-retrospectives/adapters/`.

- [ ] **Step 3: Generate and inspect**

Run: `node scripts/build-adapters.mjs`
Expected: `wrote 6 files`.

Run: `Get-Content skills/plan-retrospectives/adapters/AGENTS-MD-snippet.md -TotalCount 4`
Expected: `## Plan retrospectives`, blank, then the first body line ("Every team of one learns…").

Run: `node scripts/build-adapters.mjs --check`
Expected: `ok: 1 skills, 6 adapters`, exit 0.

- [ ] **Step 4: Commit**

```powershell
git add scripts/build-adapters.mjs skills/plan-retrospectives/adapters
git commit -m "feat: generate plan-retrospectives adapters from SKILL.md"
```

---

### Task 6: README catalog, install table, and authoring guide

**Files:**
- Modify: `README.md`
- Modify: `CONTRIBUTING.md`
- Test: `scripts/lib/docs.test.mjs`

**Interfaces:**
- Consumes: `ADAPTER_FILES` from `./adapters.mjs`; the skill directories.
- Produces: documentation tests enforcing catalog and adapter coverage.

- [ ] **Step 1: Write the failing documentation tests**

`scripts/lib/docs.test.mjs` asserts, reading from `process.cwd()`:

```js
test('every skill appears in the README catalog', () => { /* for each dir in skills/, README includes `skills/<dir>/` */ });
test('every adapter filename appears in the README install table', () => { /* for each ADAPTER_FILES entry, README includes it */ });
test('README covers every supported tool', () => { /* includes OpenCode, Claude Code, Codex, Copilot, Cursor, Windsurf, Cline, Gemini, Antigravity */ });
test('CONTRIBUTING states the canonical and generated rules', () => { /* includes "never edit" and "build-adapters.mjs" */ });
test('LICENSE is MIT for makskills contributors', () => { /* starts "MIT License", includes "makskills contributors" */ });
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test scripts/lib/docs.test.mjs`
Expected: FAIL on missing catalog/tool rows.

- [ ] **Step 3: Write the README and CONTRIBUTING**

README: short intro and philosophy; catalog table with a `plan-retrospectives` row; the nine-tool install table from the spec (exact paths, including OpenCode plural `skills`, Codex `AGENTS.override.md`, Gemini `/memory refresh`, Cursor `.md` ignored, Windsurf 6k/12k cap with the manual split note); "how to add a skill" pointer.

CONTRIBUTING: the canonical format, frontmatter rules, the generator commands (`node scripts/build-adapters.mjs`, `--check`), "adapters are generated — never edit them", tests command, and the folder-name permanence rule.

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test scripts/lib/docs.test.mjs`
Expected: PASS, all tests.

- [ ] **Step 5: Commit**

```powershell
git add README.md CONTRIBUTING.md scripts/lib/docs.test.mjs
git commit -m "docs: catalogue, install table, and authoring guide"
```

---

### Task 7: Whole-repository verification

**Files:**
- None created; fixes only if verification exposes a gap.

**Interfaces:**
- Consumes: everything above.

- [ ] **Step 1: Run the full test suite**

Run: `node --test scripts/lib/skill.test.mjs scripts/lib/adapters.test.mjs scripts/lib/docs.test.mjs`
Expected: PASS, no failures.

- [ ] **Step 2: Verify adapters are in sync**

Run: `node scripts/build-adapters.mjs --check`
Expected: `ok: 1 skills, 6 adapters`, exit 0.

- [ ] **Step 3: Verify the imported skill's behaviour is unchanged**

Run:

```powershell
$new = (Get-Content skills/plan-retrospectives/SKILL.md -Raw) -replace '(?s)^---.*?\r?\n---\r?\n\r?\n', ''
$old = (Get-Content V:/Dev/Projects/plan-retrospectives/adapters/SKILL.md -Raw) -replace '(?s)^---.*?\r?\n---\r?\n\r?\n', ''
if (($new -replace '\r\n', "`n") -ne ($old -replace '\r\n', "`n")) { throw "canonical content diverged" }
```

Expected: no exception (title and body match the old `SKILL.md`; frontmatter is already excluded).

- [ ] **Step 4: Verify a clean consumer install**

```powershell
$tmp = Join-Path $env:TEMP ("makskills-install-" + [guid]::NewGuid())
New-Item -ItemType Directory -Path (Join-Path $tmp ".opencode/skills/demo") -Force | Out-Null
Copy-Item skills/plan-retrospectives/SKILL.md (Join-Path $tmp ".opencode/skills/demo/SKILL.md")
Select-String -Path (Join-Path $tmp ".opencode/skills/demo/SKILL.md") -Pattern '^name: plan-retrospectives$'
Remove-Item -Recurse -Force $tmp
```

Expected: one match — the file is directly consumable with no build step.

- [ ] **Step 5: Verify git state and commit any fixes**

Run: `git status --short`
Expected: clean (or only intentional fixes). Commit fixes with `fix: …`, then re-run Steps 1–4.

- [ ] **Step 6: Report**

Record the command outputs in the task report: test counts, the `--check` line, and any remaining risks (Windsurf size cap is documented, not solved).
