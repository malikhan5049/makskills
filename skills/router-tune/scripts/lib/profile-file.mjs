import { parseJsonc } from "./jsonc.mjs";

export const REGIONS = {
  presets: {
    open: "// >>> router-tune:presets (managed) >>>",
    close: "// <<< router-tune:presets <<<",
  },
  fallback: {
    open: "// >>> router-tune:fallback (managed) >>>",
    close: "// <<< router-tune:fallback <<<",
  },
};

export function detectEol(text) {
  return text.includes("\r\n") ? "\r\n" : "\n";
}

function skipWsAndComments(text, i) {
  while (i < text.length) {
    const ch = text[i];
    if (ch === " " || ch === "\t" || ch === "\r" || ch === "\n") {
      i += 1;
      continue;
    }
    if (ch === "/" && text[i + 1] === "/") {
      while (i < text.length && text[i] !== "\n") i += 1;
      continue;
    }
    if (ch === "/" && text[i + 1] === "*") {
      i += 2;
      while (i < text.length && !(text[i] === "*" && text[i + 1] === "/")) i += 1;
      i += 2;
      continue;
    }
    return i;
  }
  return i;
}

function readString(text, i) {
  let j = i + 1;
  while (j < text.length) {
    if (text[j] === "\\") {
      j += 2;
      continue;
    }
    if (text[j] === '"') return { value: text.slice(i + 1, j), end: j + 1 };
    j += 1;
  }
  throw new SyntaxError("unterminated string");
}

function skipValue(text, i) {
  const ch = text[i];
  if (ch === '"') return readString(text, i).end;
  if (ch === "{" || ch === "[") {
    let depth = 0;
    let j = i;
    while (j < text.length) {
      const c = text[j];
      if (c === '"') {
        j = readString(text, j).end;
        continue;
      }
      if (c === "/" && text[j + 1] === "/") {
        while (j < text.length && text[j] !== "\n") j += 1;
        continue;
      }
      if (c === "/" && text[j + 1] === "*") {
        j += 2;
        while (j < text.length && !(text[j] === "*" && text[j + 1] === "/")) j += 1;
        j += 2;
        continue;
      }
      if (c === "{" || c === "[") depth += 1;
      else if (c === "}" || c === "]") {
        depth -= 1;
        if (depth === 0) return j + 1;
      }
      j += 1;
    }
    throw new SyntaxError("unterminated container");
  }
  let j = i;
  while (j < text.length && !",}]".includes(text[j])) j += 1;
  return j;
}

function scanObject(text, openBrace) {
  const members = [];
  let i = openBrace + 1;
  for (;;) {
    i = skipWsAndComments(text, i);
    if (i >= text.length) throw new SyntaxError("unterminated object");
    if (text[i] === "}") return members;
    if (text[i] === ",") {
      i += 1;
      continue;
    }
    if (text[i] !== '"') throw new SyntaxError(`expected key at ${i}`);
    const key = readString(text, i);
    let j = skipWsAndComments(text, key.end);
    if (text[j] !== ":") throw new SyntaxError(`expected ':' at ${j}`);
    j = skipWsAndComments(text, j + 1);
    const valueEnd = skipValue(text, j);
    members.push({ key: key.value, valueStart: j, valueEnd });
    i = valueEnd;
  }
}

function rootBrace(text) {
  const i = skipWsAndComments(text, 0);
  if (text[i] !== "{") throw new SyntaxError("override file must be a JSON object");
  return i;
}

function findObjectBrace(text, path) {
  let brace = rootBrace(text);
  for (const key of path) {
    const member = scanObject(text, brace).find((m) => m.key === key);
    if (!member || text[member.valueStart] !== "{") return null;
    brace = member.valueStart;
  }
  return brace;
}

function insertAtStart(text, brace, block, eol) {
  const members = scanObject(text, brace);
  const needsComma = members.length > 0;
  const tail = needsComma ? "," : "";
  return `${text.slice(0, brace + 1)}${eol}${block}${tail}${text.slice(brace + 1)}`;
}

function indentUnit(depth) {
  return "  ".repeat(depth);
}

function markerBlock(eol, depth, region) {
  const pad = indentUnit(depth);
  return `${pad}${region.open}${eol}${pad}${region.close}`;
}

function ensureRegion(text, name) {
  const region = REGIONS[name];
  if (text.includes(region.open) && text.includes(region.close)) return text;
  const eol = detectEol(text);
  const path = name === "presets" ? ["presets"] : ["fallback", "presets"];
  let brace = findObjectBrace(text, path);

  if (brace !== null) {
    const depth = (name === "presets" ? 1 : 2) + 1;
    const block = markerBlock(eol, depth, region);
    return `${text.slice(0, brace + 1)}${eol}${block}${text.slice(brace + 1)}`;
  }

  if (name === "presets") {
    const block = `${indentUnit(1)}"presets": {${eol}${markerBlock(eol, 2, region)}${eol}${indentUnit(1)}}`;
    return insertAtStart(text, rootBrace(text), block, eol);
  }

  const block = `${indentUnit(1)}"fallback": {${eol}${indentUnit(2)}"presets": {${eol}${markerBlock(eol, 3, region)}${eol}${indentUnit(2)}}${eol}${indentUnit(1)}}`;
  return insertAtStart(text, rootBrace(text), block, eol);
}

export function ensureRegions(text) {
  parseJsonc(text);
  let out = text;
  out = ensureRegion(out, "fallback");
  out = ensureRegion(out, "presets");
  parseJsonc(out);
  return out;
}

export function findRegion(text, name) {
  const region = REGIONS[name];
  if (!region) throw new Error(`unknown region: ${name}`);
  const openCount = text.split(region.open).length - 1;
  const closeCount = text.split(region.close).length - 1;
  if (openCount > 1 || closeCount > 1) throw new Error(`duplicate region markers for ${name}`);
  if (openCount !== 1 || closeCount !== 1) return null;

  const openStart = text.indexOf(region.open);
  const openEnd = openStart + region.open.length;
  const closeStart = text.indexOf(region.close);
  if (closeStart < openEnd) throw new Error(`region markers out of order for ${name}`);
  return { openStart, openEnd, closeStart, region };
}

export function renderPresetEntry(name, presetBody, eol = "\n") {
  const json = JSON.stringify(presetBody, null, 2).split("\n").join(`${eol}    `);
  return `${eol}    ${JSON.stringify(name)}: ${json},`;
}

export function renderFallbackEntry(name, mapping, eol = "\n") {
  const json = JSON.stringify(mapping, null, 2).split("\n").join(`${eol}    `);
  return `${eol}    ${JSON.stringify(name)}: ${json},`;
}

export function replaceRegion(text, name, body) {
  const found = findRegion(text, name);
  if (!found) throw new Error(`region not found: ${name}`);
  const eol = detectEol(text);
  let rendered = String(body).replace(/\r?\n/g, eol).replace(/\s+$/, "");

  const afterClose = text.slice(found.closeStart + found.region.close.length);
  const hasFollowing = afterClose.trimStart()[0] !== "}";
  rendered = rendered.replace(/,\s*$/, "");
  if (hasFollowing) rendered = `${rendered},`;

  const closeLineStart = text.lastIndexOf("\n", found.closeStart) + 1;
  const closePad = text.slice(closeLineStart, found.closeStart);
  const out = `${text.slice(0, found.openEnd)}${rendered}${eol}${closePad}${text.slice(found.closeStart)}`;
  parseJsonc(out);
  return out;
}

export function outsideText(text) {
  let out = text;
  for (const name of Object.keys(REGIONS)) {
    const found = findRegion(out, name);
    if (!found) continue;
    out = `${out.slice(0, found.openEnd)}${out.slice(found.closeStart)}`;
  }
  return out;
}

export function assertOutsideIdentical(before, after) {
  if (outsideText(before) !== outsideText(after)) {
    throw new Error("write changed bytes outside the managed regions");
  }
}
