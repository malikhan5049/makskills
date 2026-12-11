import fs from 'node:fs';
import path from 'node:path';
import { parseSkillFile, validateSkill } from './skill.mjs';

export const ADAPTER_FILES = [
  'AGENTS-MD-snippet.md',
  'GEMINI-MD-snippet.md',
  'copilot-instructions.md',
  'cursor-rule.mdc',
  'windsurf-rules.md',
  'cline-rules.md',
];

function normalizeBody(body) {
  return body.endsWith('\n') ? body : `${body}\n`;
}

export function renderAdapters({ description, title, body }) {
  const text = normalizeBody(body);
  return {
    'AGENTS-MD-snippet.md': `## ${title}\n\n${text}`,
    'GEMINI-MD-snippet.md': `## ${title}\n\n${text}`,
    'copilot-instructions.md': `## ${title}\n\n${text}`,
    'cursor-rule.mdc': `---\ndescription: ${description}\nalwaysApply: true\n---\n\n# ${title}\n\n${text}`,
    'windsurf-rules.md': `---\ntrigger: always_on\n---\n\n# ${title}\n\n${text}`,
    'cline-rules.md': `# ${title}\n\n${text}`,
  };
}

function listSkillDirs(skillsDir) {
  return fs
    .readdirSync(skillsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

function readNormalized(filePath) {
  return fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n');
}

function readSkill(skillsDir, dirName) {
  const text = readNormalized(path.join(skillsDir, dirName, 'SKILL.md'));
  const parsed = parseSkillFile(text);
  return { parsed, errors: validateSkill({ dirName, ...parsed }) };
}

function relativeToSkillsRoot(skillsDir, filePath) {
  return path.relative(path.dirname(skillsDir), filePath);
}

export function checkAdapters(skillsDir) {
  const invalid = [];
  const drifted = [];
  const unexpected = [];

  for (const dirName of listSkillDirs(skillsDir)) {
    let parsed;
    let errors;
    try {
      ({ parsed, errors } = readSkill(skillsDir, dirName));
    } catch (error) {
      invalid.push({ dir: dirName, errors: [error.message] });
      continue;
    }

    if (errors.length > 0) {
      invalid.push({ dir: dirName, errors });
      continue;
    }

    const adaptersDir = path.join(skillsDir, dirName, 'adapters');
    for (const [file, content] of Object.entries(renderAdapters(parsed))) {
      const target = path.join(adaptersDir, file);
      if (!fs.existsSync(target) || readNormalized(target) !== content) {
        drifted.push(relativeToSkillsRoot(skillsDir, target));
      }
    }

    if (fs.existsSync(adaptersDir)) {
      for (const file of fs.readdirSync(adaptersDir)) {
        if (!ADAPTER_FILES.includes(file)) {
          unexpected.push(
            relativeToSkillsRoot(skillsDir, path.join(adaptersDir, file)),
          );
        }
      }
    }
  }

  return { invalid, drifted, unexpected };
}

export function writeAdapters(skillsDir) {
  const written = [];

  for (const dirName of listSkillDirs(skillsDir)) {
    const { parsed, errors } = readSkill(skillsDir, dirName);
    if (errors.length > 0) {
      throw new Error(`${dirName}: ${errors.join('; ')}`);
    }

    const adaptersDir = path.join(skillsDir, dirName, 'adapters');
    fs.mkdirSync(adaptersDir, { recursive: true });
    for (const [file, content] of Object.entries(renderAdapters(parsed))) {
      const target = path.join(adaptersDir, file);
      fs.writeFileSync(target, content);
      written.push(relativeToSkillsRoot(skillsDir, target));
    }
  }

  return written;
}
