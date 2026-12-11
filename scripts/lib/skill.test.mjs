import test from 'node:test';
import assert from 'node:assert/strict';
import { parseSkillFile, validateSkill } from './skill.mjs';

const valid = `---
name: demo
description: Use when testing the parser.
---

# Demo

Body line.
`;

test('parses name, description, title, body', () => {
  const skill = parseSkillFile(valid);
  assert.equal(skill.frontmatter.name, 'demo');
  assert.equal(skill.frontmatter.description, 'Use when testing the parser.');
  assert.equal(skill.title, 'Demo');
  assert.equal(skill.body, 'Body line.\n');
});

test('parses CRLF and a UTF-8 BOM', () => {
  const skill = parseSkillFile('\uFEFF' + valid.replace(/\n/g, '\r\n'));
  assert.equal(skill.frontmatter.name, 'demo');
  assert.equal(skill.frontmatter.description, 'Use when testing the parser.');
  assert.equal(skill.title, 'Demo');
  assert.equal(skill.body, 'Body line.\n');
});

test('rejects a folder/name mismatch', () => {
  const errors = validateSkill({
    dirName: 'other',
    frontmatter: { name: 'demo', description: 'Use when testing.' },
    title: 'Demo',
    body: 'Body line.\n',
  });
  assert.equal(errors.length, 1);
  assert.match(errors[0], /name/);
});

test('accepts a valid skill', () => {
  const errors = validateSkill({
    dirName: 'demo',
    frontmatter: { name: 'demo', description: 'Use when testing.' },
    title: 'Demo',
    body: 'Body line.\n',
  });
  assert.deepEqual(errors, []);
});

test('rejects a description not starting with "Use when"', () => {
  const errors = validateSkill({
    dirName: 'demo',
    frontmatter: { name: 'demo', description: 'Helps with testing.' },
    title: 'Demo',
    body: 'Body line.\n',
  });
  assert.equal(errors.length, 1);
  assert.match(errors[0], /Use when/);
});

test('rejects a description containing a colon-space', () => {
  const errors = validateSkill({
    dirName: 'demo',
    frontmatter: { name: 'demo', description: 'Use when testing: always.' },
    title: 'Demo',
    body: 'Body line.\n',
  });
  assert.equal(errors.length, 1);
  assert.match(errors[0], /colon/);
});

test('rejects a second H1 in the body', () => {
  const errors = validateSkill({
    dirName: 'demo',
    frontmatter: { name: 'demo', description: 'Use when testing.' },
    title: 'Demo',
    body: '# Extra\n\nBody line.\n',
  });
  assert.equal(errors.length, 1);
  assert.match(errors[0], /H1/);
});

test('rejects a file with no frontmatter', () => {
  assert.throws(() => parseSkillFile('# Demo\n\nBody line.\n'), /cannot find frontmatter/);
});
