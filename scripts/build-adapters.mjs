import fs from 'node:fs';
import path from 'node:path';
import { ADAPTER_FILES, checkAdapters, writeAdapters } from './lib/adapters.mjs';

const check = process.argv.includes('--check');
const skillsDir = path.join(process.cwd(), 'skills');

function countSkills() {
  return fs
    .readdirSync(skillsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory()).length;
}

if (check) {
  const { invalid, drifted, unexpected } = checkAdapters(skillsDir);

  for (const { dir, errors } of invalid) {
    console.error(`invalid skill: ${dir}`);
    for (const error of errors) {
      console.error(`  ${error}`);
    }
  }

  for (const file of drifted) {
    console.error(`drifted: ${file}`);
  }

  for (const file of unexpected) {
    console.error(`unexpected: ${file}`);
  }

  if (invalid.length > 0 || drifted.length > 0 || unexpected.length > 0) {
    process.exitCode = 1;
  } else {
    console.log(`ok: ${countSkills()} skills, ${countSkills() * ADAPTER_FILES.length} adapters`);
  }
} else {
  const written = writeAdapters(skillsDir);
  console.log(`wrote ${written.length} files`);
}
