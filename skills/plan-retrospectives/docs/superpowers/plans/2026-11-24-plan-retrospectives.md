# plan-retrospectives Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the universal, opt-in retrospective plugin repo: one canonical ritual (`retro.md`), self-contained adapters for the major coding agents, and a README with per-agent install/use instructions.

**Architecture:** Markdown-only package. `retro.md` is the single source of truth for the ritual (framework-agnostic plan-start injection, plan-end recording, consent gate, entry template, 3-hot-entry cap). Each adapter inlines the ritual verbatim so install is copy-one-file into the agent's instructions location. No code, no dependencies, no build tooling.

**Tech Stack:** Markdown, git. Web search to verify each agent's current instructions mechanism and destination paths.

**Spec:** `docs/specs/2026-11-24-plan-retrospectives-design.md` (this plan argues from the spec; executors read both)

## Global Constraints

- All ritual logic lives in `retro.md`; each adapter carries it **verbatim-inlined** (self-contained). No adapter may paraphrase, shorten, or add ritual behavior. (Spec: "Adapter refinement".)
- Opt-in consent gate is the ritual's mandatory first action in a project; a declined project is marked permanently and never asked again, never recorded. (Spec: "Anti-goals", "The ritual".)
- Data file: `.retro.md` at project root by default; if `docs/superpowers/retrospectives.md` already exists, use it. (Spec: "Goals".)
- Hot record capped at 3 newest entries; older entries move to an `## Archive` section at the bottom of the same file, never deleted. (Spec: "The ritual".)
- The normative sections of `retro.md` and every adapter must not name any specific agent or framework in trigger definitions; superpowers appears only in an advisory note. (Spec: "Framework-agnostic triggering".)
- Repo language: English, plain Markdown. No build tooling, no package.json, no tests framework — verification is content checklists. (Spec: "Non-goals".)
- Repo location: `D:\Dev\Projects\plan-retrospectives` (new standalone repo).

## Review Focus

- **Consent bypass:** a project that declined must never be recorded in nor asked again. Expected: the disabled marker (first line of `.retro.md`) short-circuits both. → Pinned in Task 2 checklist step (marker semantics in ritual text) and Task 6 (README documents it).
- **Adapter drift:** adapters paraphrasing or extending the ritual breaks the one-source-of-truth rule. Expected: adapters carry the ritual section byte-identical to `retro.md`'s. → Pinned in Task 7 sync-check step.
- **Stale agent paths:** install instructions copied from memory rot fast. Expected: every destination path in the README is dated and traceable to the research doc. → Pinned in Task 1 (research doc) and Task 6 (README cites `docs/research/…md`).
- **Framework coupling:** trigger definitions that only make sense under superpowers leave non-superpowers agents with no anchor. Expected: plan-start/plan-end defined in self-contained terms. → Pinned in Task 2 checklist step (normative section names no framework).
- **Existing retro layouts:** a project already using supportfolio-style files must not get a second data file. Expected: ritual detects `docs/superpowers/retrospectives.md` and uses it. → Pinned in Task 2 (file-location rule) and Task 6 (README).

---

### Task 1: Scaffold repo + verify current agent instruction mechanisms

**Files:**
- Create: `LICENSE` (MIT, copyright 2026 plan-retrospectives contributors)
- Create: `docs/research/agent-instructions-2026-11-24.md`
- Create: `.gitignore` (ignore OS junk: `Thumbs.db`, `.DS_Store`)

**Interfaces:**
- Produces: the research doc's **facts table** — one row per agent: agent name; mechanism type (`skill-matched` or `always-in-context`); global install path; per-project install path; adapter file this plan maps it to; source URL. Task 6 (README) consumes this table; Tasks 3–5 consume the adapter mappings.

- [ ] **Step 1: Init the repo**

```bash
cd D:\Dev\Projects\plan-retrospectives
git init
```

- [ ] **Step 2: Write `.gitignore` and MIT `LICENSE`**

- [ ] **Step 3: Research each agent's instructions mechanism (web search against official docs)**

For each of: Claude Code, OpenCode, Codex CLI, GitHub Copilot, Cursor, Antigravity, Gemini CLI, Windsurf, Cline — verify TODAY: the mechanism (skill/instruction file/rules), the exact global path, the exact per-project path, and whether it is skill-matched or always-in-context. Record each row with its source URL and the date.

- [ ] **Step 4: Decide the adapter mapping**

Using the facts table, map each agent to one adapter: `SKILL.md` (skill-matched agents), `AGENTS-MD-snippet.md` (AGENTS.md-family), `copilot-instructions.md`, `cursor-rule.mdc`, `windsurf-rules.md`, `cline-rules.md` — or flag an agent needing a new adapter file if its mechanism fits none (record the decision and rationale in the research doc).

- [ ] **Step 5: Verify coverage**

Checklist: all 9 agents have a row with all 5 fields and a source URL; every agent maps to exactly one adapter; any uncertainty is marked UNCERTAIN with what to double-check in Task 6.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "chore: scaffold repo; research agent instruction mechanisms"
```

---

### Task 2: `retro.md` — the canonical ritual

**Files:**
- Create: `retro.md`

**Interfaces:**
- Produces: the ritual text (consent gate wording, injection rule, recording rule, entry template, rotation rule, file-location rule, disabled-marker format). Tasks 3–5 inline it verbatim; Task 6 documents it.

- [ ] **Step 1: Write `retro.md` with exactly these sections, in order**

1. **Title + one-paragraph purpose** (what this ritual is, who it serves).
2. **When this applies** — framework-agnostic trigger definitions:
   - Plan start: "Before you design, plan, or build anything that takes more than trivial steps — before producing any design document or task breakdown — read the project's retrospective file and apply every open Continue/Stop item as guidelines for the coming work."
   - Plan end: "When a piece of work is done and verified, before you report completion, record one retrospective entry."
3. **Consent gate (always first)** — exact question to ask once per project:
   > "Want me to keep a retrospective record for this project? (what went well / what to continue / what to stop, applied to future plans)"
   - Yes → create `.retro.md` with a `# Retrospectives` heading.
   - No → create `.retro.md` whose entire first line is `<!-- plan-retrospectives: opted out YYYY-MM-DD -->`; never ask again, never record.
   - If `.retro.md` exists: opted-out marker → do nothing, ever; otherwise proceed silently (consent already given).
4. **File location rule** — default `.retro.md` at project root; if `docs/superpowers/retrospectives.md` already exists, use it instead (never create a second data file).
5. **Injection rule** — after reading, apply each open Continue/Stop item as a guideline for the coming work; if the file has none, move on without comment.
6. **Recording rule + entry template** (exact shape):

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

   New entries go at the top, newest first. Ask the user the three questions in their own words if the work didn't make them obvious; keep entries terse.
7. **Rotation rule** — keep the 3 newest entries in the main list; move older ones under an `## Archive` heading at the bottom of the same file. Never delete entries.
8. **Advisory note (non-normative)** — "If a planning framework or skill is present (e.g. a structured planning skill), inject before invoking it, and record as the plan's final task."

- [ ] **Step 2: Run the self-check checklist**

- [ ] Normative sections (2–7) name no agent or framework (superpowers appears only in section 8). Verify with a search for agent names in `retro.md`.
- [ ] Consent wording matches the pinned question above, verbatim.
- [ ] Disabled-marker format matches: first line `<!-- plan-retrospectives: opted out YYYY-MM-DD -->`.
- [ ] Entry template matches the pinned shape exactly.
- [ ] Cap is 3, archive-in-same-file, never-delete.

- [ ] **Step 3: Commit**

```bash
git add retro.md
git commit -m "feat: canonical retrospective ritual"
```

---

### Task 3: Skill adapter (`adapters/SKILL.md`)

**Files:**
- Create: `adapters/SKILL.md`

**Interfaces:**
- Consumes: ritual text from Task 2 (verbatim inline).
- Produces: the adapter file Tasks 6 documents for Claude Code + OpenCode (per Task 1's mapping).

- [ ] **Step 1: Write `adapters/SKILL.md`**

Frontmatter: `name: plan-retrospectives`; `description:` must say, in its own words, "use when starting or finishing any multi-step design, planning, or build work — injects past lessons before planning and records a retrospective after completion" (trigger phrasing is the delivery mechanism for skill-matched agents; this is the one place an adapter carries trigger text). Body: the ritual from `retro.md` sections 2–8, verbatim, adapted only in that "the project's retrospective file" wording stays as-is.

- [ ] **Step 2: Verify**

Checklist: frontmatter has exactly `name` and `description`; the description stands alone (readable without `retro.md`); the ritual body matches `retro.md` sections 2–8 with no paraphrase or additions beyond the description; no install-specific paths inside the body.

- [ ] **Step 3: Commit**

```bash
git add adapters/SKILL.md
git commit -m "feat: skill adapter for Claude Code and OpenCode"
```

---

### Task 4: Always-in-context adapters (AGENTS.md family + Copilot)

**Files:**
- Create: `adapters/AGENTS-MD-snippet.md`
- Create: `adapters/copilot-instructions.md`

**Interfaces:**
- Consumes: ritual text from Task 2 (verbatim inline); adapter mapping from Task 1.
- Produces: adapter files Task 6 documents for Codex CLI, Gemini CLI, Antigravity, Jules, OpenCode-AGENTS.md users (snippet) and GitHub Copilot (instructions file).

- [ ] **Step 1: Write `adapters/AGENTS-MD-snippet.md`**

A one-line heading (`## Plan retrospectives (opt-in ritual)`) followed by the ritual from `retro.md` sections 2–8, verbatim. No frontmatter — this text is appended to a project's or user's existing `AGENTS.md`.

- [ ] **Step 2: Write `adapters/copilot-instructions.md`**

Same body as Step 1 (a one-line heading + verbatim ritual). Formatted to be appended to `.github/copilot-instructions.md` (or a dedicated `.github/instructions/plan-retrospectives.instructions.md` file per Task 1's findings — follow the mapping, and if Copilot supports separate instructions files, note both options in Task 6, choosing the dedicated file as primary).

- [ ] **Step 3: Verify**

Checklist: both files' ritual text matches `retro.md` sections 2–8 verbatim; each has exactly one heading line of its own and nothing install-specific in the body.

- [ ] **Step 4: Commit**

```bash
git add adapters/AGENTS-MD-snippet.md adapters/copilot-instructions.md
git commit -m "feat: always-in-context adapters (AGENTS.md family, Copilot)"
```

---

### Task 5: Remaining adapters (Cursor, Windsurf, Cline, + any from Task 1)

**Files:**
- Create: `adapters/cursor-rule.mdc`
- Create: `adapters/windsurf-rules.md`
- Create: `adapters/cline-rules.md`
- Create: any additional adapter flagged in Task 1 Step 4 (exact path decided there)

**Interfaces:**
- Consumes: ritual text from Task 2 (verbatim inline); adapter mapping + frontmatter requirements from Task 1 (e.g. Cursor `.mdc` frontmatter: `description`, `globs`, `alwaysApply: true` — use the exact format Task 1 verified).

- [ ] **Step 1: Write each adapter file in its agent's verified format**

One-line heading + the ritual from `retro.md` sections 2–8, verbatim, inside whatever frontmatter/wrapper the agent's format requires (per Task 1's research).

- [ ] **Step 2: Verify**

Checklist: every file's ritual text matches `retro.md` sections 2–8 verbatim; frontmatter matches Task 1's verified format for that agent; no install-specific paths in the bodies.

- [ ] **Step 3: Commit**

```bash
git add adapters/
git commit -m "feat: adapters for Cursor, Windsurf, Cline (+ flagged agents)"
```

---

### Task 6: README — install and use, per agent

**Files:**
- Create: `README.md`

**Interfaces:**
- Consumes: facts table from Task 1; adapter files from Tasks 3–5; ritual summary from Task 2.

- [ ] **Step 1: Write `README.md` with exactly these sections**

1. **What this is** — one paragraph: an opt-in retrospective ritual for AI coding agents; records what went well / continue / stop at the end of every plan, injects the lessons at the start of the next; strictly opt-in.
2. **How opt-in works** — the three levels (install the adapter; per-project consent asked once, declined = marked and never asked again; optionally commit the adapter per project so it travels).
3. **Quick install table** — one row per agent (from Task 1's facts table): agent, adapter file, global destination path, per-project destination path, verified date.
4. **Per-agent sections** — for each agent: 2–4 numbered copy/install steps for global and per-project; where the data file appears afterward; what the user will see at plan start/plan end. UNCERTAIN items from Task 1 get verified here before writing.
5. **Using it with superpowers** — short note: nothing to configure; the ritual anchors to the planning skill; inject happens before the plan is written, recording as the plan's last task.
6. **The data file** — `.retro.md` format sample (the Task 2 entry template, one filled example), the 3-hot-entry + `## Archive` rotation, the file-location override (`docs/superpowers/retrospectives.md` if present), and the opted-out marker meaning.
7. **Maintenance rule** — `retro.md` is canonical; change the ritual there first, then propagate verbatim to every adapter; adapters must not diverge.
8. **License** — MIT.

- [ ] **Step 2: Verify**

Checklist: every destination path in the table traces to `docs/research/agent-instructions-2026-11-24.md` with a date; all 9 agents have per-agent sections; the sample data file matches Task 2's template; the consent story matches Task 2's pinned wording; no install step requires more than copying one file (plus, where the mechanism demands, appending one snippet).

- [ ] **Step 3: Commit**

```bash
git add README.md
git commit -m "docs: README with per-agent install and use"
```

---

### Task 7: Adapter sync check + final commit

**Files:**
- Modify: none (check only; fix adapters if the check fails)

**Interfaces:**
- Consumes: `retro.md` (canonical) and all adapter files from Tasks 3–5.

- [ ] **Step 1: Verbatim-sync check across all adapters**

For each adapter, diff its ritual section against `retro.md` sections 2–8. Expected: no differences beyond each adapter's own heading line, frontmatter, and the skill description (Task 3's one exception). Any paraphrase, omission, or addition → fix the adapter to match `retro.md`, never the reverse.

- [ ] **Step 2: Repo-level review**

Checklist: no build tooling or package.json anywhere; `docs/specs/`, `docs/research/`, `docs/superpowers/plans/` present as documentation; every file committed; `git status` clean.

- [ ] **Step 3: Commit (only if Task 7 fixed adapters)**

```bash
git add adapters/
git commit -m "fix: sync adapters with canonical ritual"
```
