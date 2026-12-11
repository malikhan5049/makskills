import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const script = path.join(here, 'build-adapters.mjs');

const skillText = `---
name: demo
description: Use when testing the CLI.
---

# Demo

Body line.
`;

function makeRoot() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'makskills-cli-'));
  const dir = path.join(root, 'skills', 'demo');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'SKILL.md'), skillText);
  return root;
}

function run(args, cwd) {
  return spawnSync(process.execPath, [script, ...args], {
    cwd,
    encoding: 'utf8',
  });
}

test('--check exits 1 and names drifted files before generation', () => {
  const root = makeRoot();
  try {
    const result = run(['--check'], root);
    assert.equal(result.status, 1);
    const driftedLines = result.stderr
      .split('\n')
      .filter((line) => line.startsWith('drifted: '));
    assert.equal(driftedLines.length, 6);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('write mode generates adapters and --check then exits 0', () => {
  const root = makeRoot();
  try {
    const write = run([], root);
    assert.equal(write.status, 0);
    assert.equal(write.stdout.trim(), 'wrote 6 files');

    const check = run(['--check'], root);
    assert.equal(check.status, 0);
    assert.equal(check.stdout.trim(), 'ok: 1 skills, 6 adapters');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('--check exits 1 and reports an orphaned adapter', () => {
  const root = makeRoot();
  try {
    const write = run([], root);
    assert.equal(write.status, 0);
    fs.writeFileSync(
      path.join(root, 'skills', 'demo', 'adapters', 'old-tool.md'),
      'stale\n',
    );
    const result = run(['--check'], root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /unexpected: .*old-tool\.md/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('--check exits 1 and reports an invalid skill', () => {
  const root = makeRoot();
  try {
    fs.writeFileSync(
      path.join(root, 'skills', 'demo', 'SKILL.md'),
      '---\nname: other\ndescription: Use when testing the CLI.\n---\n\n# Demo\n\nBody line.\n',
    );
    const result = run(['--check'], root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /invalid skill: demo/);
    assert.match(result.stderr, /name/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
