import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ADAPTER_FILES,
  renderAdapters,
  checkAdapters,
  writeAdapters,
} from './adapters.mjs';
import { parseSkillFile } from './skill.mjs';

const skill = {
  name: 'demo',
  description: 'Use when testing adapters.',
  title: 'Demo',
  body: 'Body line.\n',
};

const skillText = `---
name: demo
description: Use when testing adapters.
---

# Demo

Body line.
`;

function makeSkillsDir() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'makskills-'));
  const skillsDir = path.join(root, 'skills');
  const dir = path.join(skillsDir, 'demo');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'SKILL.md'), skillText);
  return { root, skillsDir, dir };
}

test('lists exactly the six adapter files', () => {
  assert.deepEqual(ADAPTER_FILES, [
    'AGENTS-MD-snippet.md',
    'GEMINI-MD-snippet.md',
    'copilot-instructions.md',
    'cursor-rule.mdc',
    'windsurf-rules.md',
    'cline-rules.md',
  ]);
});

test('snippet adapters start with one ## Title and no H1', () => {
  for (const file of [
    'AGENTS-MD-snippet.md',
    'GEMINI-MD-snippet.md',
    'copilot-instructions.md',
  ]) {
    const text = renderAdapters(skill)[file];
    assert.ok(text.startsWith('## Demo\n\nBody line.\n'));
    assert.equal(text.match(/^## /gm).length, 1);
    assert.equal(text.match(/^# /gm), null);
  }
});

test('cursor adapter has frontmatter with alwaysApply and keeps the H1', () => {
  assert.equal(
    renderAdapters(skill)['cursor-rule.mdc'],
    '---\ndescription: Use when testing adapters.\nalwaysApply: true\n---\n\n# Demo\n\nBody line.\n',
  );
});

test('windsurf adapter uses trigger: always_on', () => {
  assert.equal(
    renderAdapters(skill)['windsurf-rules.md'],
    '---\ntrigger: always_on\n---\n\n# Demo\n\nBody line.\n',
  );
});

test('cline adapter is title plus body only', () => {
  assert.equal(renderAdapters(skill)['cline-rules.md'], '# Demo\n\nBody line.\n');
});

test('checkAdapters reports missing, drifted, and invalid skills', () => {
  const { root, skillsDir, dir } = makeSkillsDir();
  try {
    let result = checkAdapters(skillsDir);
    assert.deepEqual(result.invalid, []);
    assert.deepEqual(
      result.drifted,
      ADAPTER_FILES.map((file) => path.join('skills', 'demo', 'adapters', file)),
    );

    writeAdapters(skillsDir);
    result = checkAdapters(skillsDir);
    assert.deepEqual(result.drifted, []);

    fs.appendFileSync(path.join(dir, 'adapters', 'cursor-rule.mdc'), 'x');
    result = checkAdapters(skillsDir);
    assert.deepEqual(result.drifted, [
      path.join('skills', 'demo', 'adapters', 'cursor-rule.mdc'),
    ]);

    fs.writeFileSync(
      path.join(dir, 'SKILL.md'),
      '---\nname: other\ndescription: Use when testing adapters.\n---\n\n# Demo\n\nBody line.\n',
    );
    result = checkAdapters(skillsDir);
    assert.equal(result.invalid.length, 1);
    assert.equal(result.invalid[0].dir, 'demo');
    assert.match(result.invalid[0].errors[0], /name/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('checkAdapters treats CRLF adapters as in sync', () => {
  const { root, skillsDir, dir } = makeSkillsDir();
  try {
    writeAdapters(skillsDir);
    for (const file of ADAPTER_FILES) {
      const target = path.join(dir, 'adapters', file);
      const lf = fs.readFileSync(target, 'utf8');
      fs.writeFileSync(target, lf.replace(/\n/g, '\r\n'));
    }
    assert.deepEqual(checkAdapters(skillsDir).drifted, []);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('checkAdapters reports orphaned adapter files', () => {
  const { root, skillsDir, dir } = makeSkillsDir();
  try {
    writeAdapters(skillsDir);
    fs.writeFileSync(path.join(dir, 'adapters', 'old-tool.md'), 'stale\n');
    assert.deepEqual(checkAdapters(skillsDir).unexpected, [
      path.join('skills', 'demo', 'adapters', 'old-tool.md'),
    ]);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('real skill snippet has exactly one title heading', () => {
  const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
  const text = fs.readFileSync(
    path.join(root, 'skills', 'plan-retrospectives', 'SKILL.md'),
    'utf8',
  );
  const parsed = parseSkillFile(text);
  const snippet = renderAdapters(parsed)['AGENTS-MD-snippet.md'];
  const lines = snippet.split('\n');
  assert.equal(lines[0], `## ${parsed.title}`);
  assert.equal(lines.filter((line) => line === `## ${parsed.title}`).length, 1);
  assert.equal(lines.filter((line) => line.startsWith('# ')).length, 0);
});

test('writeAdapters is idempotent', () => {
  const { root, skillsDir, dir } = makeSkillsDir();
  try {
    const first = writeAdapters(skillsDir);
    const snapshot = Object.fromEntries(
      ADAPTER_FILES.map((file) => [
        file,
        fs.readFileSync(path.join(dir, 'adapters', file), 'utf8'),
      ]),
    );
    const second = writeAdapters(skillsDir);
    assert.deepEqual(second, first);
    for (const file of ADAPTER_FILES) {
      assert.equal(
        fs.readFileSync(path.join(dir, 'adapters', file), 'utf8'),
        snapshot[file],
      );
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
