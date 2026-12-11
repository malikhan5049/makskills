import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ADAPTER_FILES } from './adapters.mjs';

const root = process.cwd();
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const skillDirs = fs
  .readdirSync(path.join(root, 'skills'), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

test('every skill appears in the README catalog', () => {
  const readme = read('README.md');
  for (const dir of skillDirs) {
    assert.ok(readme.includes(`skills/${dir}/`), `README is missing skills/${dir}/`);
  }
});

test('every adapter filename appears in the README install table', () => {
  const readme = read('README.md');
  for (const file of ADAPTER_FILES) {
    assert.ok(readme.includes(file), `README is missing ${file}`);
  }
});

test('README covers every supported tool', () => {
  const readme = read('README.md');
  for (const tool of [
    'OpenCode',
    'Claude Code',
    'Codex',
    'Copilot',
    'Cursor',
    'Windsurf',
    'Cline',
    'Gemini',
    'Antigravity',
  ]) {
    assert.match(readme, new RegExp(tool, 'i'), `README is missing ${tool}`);
  }
});

test('CONTRIBUTING states the canonical and generated rules', () => {
  const contributing = read('CONTRIBUTING.md');
  assert.match(contributing, /never edit/i);
  assert.ok(contributing.includes('build-adapters.mjs'));
});

test('LICENSE is MIT for makskills contributors', () => {
  const license = read('LICENSE');
  assert.ok(license.startsWith('MIT License'));
  assert.ok(license.includes('makskills contributors'));
});
