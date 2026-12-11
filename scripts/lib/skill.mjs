export function parseSkillFile(text) {
  const clean = String(text).replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const match = clean.match(/^---\n([\s\S]*?)\n---\n/);
  if (!match) throw new Error('cannot find frontmatter');

  const frontmatter = {};
  for (const line of match[1].split('\n')) {
    if (!line.trim() || line.trimStart().startsWith('#')) continue;
    const colon = line.indexOf(':');
    if (colon === -1) continue;
    frontmatter[line.slice(0, colon).trim()] = line.slice(colon + 1).trim();
  }

  const after = clean.slice(match[0].length).replace(/^\n+/, '');
  const heading = after.match(/^# (.+)\n/);
  if (!heading) throw new Error('cannot find H1 heading');

  const body = after.slice(heading[0].length).replace(/^\n/, '');
  return { frontmatter, title: heading[1].trim(), body };
}

export function validateSkill({ dirName, frontmatter, title, body }) {
  const errors = [];
  const name = frontmatter?.name ?? '';
  const description = frontmatter?.description ?? '';

  if (!name) {
    errors.push('frontmatter name is required');
  } else if (name !== dirName) {
    errors.push(`frontmatter name "${name}" does not match folder "${dirName}"`);
  }

  if (!description) {
    errors.push('description is required');
  } else {
    if (!description.startsWith('Use when')) {
      errors.push(`description must start with "Use when": "${description}"`);
    }
    if (description.includes(': ')) {
      errors.push(`description must not contain a colon followed by a space (colon): "${description}"`);
    }
  }

  if (!title) {
    errors.push('an H1 title is required');
  }

  const extraHeadings = [];
  let inFence = false;
  for (const line of String(body ?? '').split('\n')) {
    if (/^(```|~~~)/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (!inFence && line.startsWith('# ')) extraHeadings.push(line);
  }
  if (extraHeadings.length > 0) {
    errors.push(`body must not contain additional H1 headings: ${extraHeadings.join(', ')}`);
  }

  return errors;
}
