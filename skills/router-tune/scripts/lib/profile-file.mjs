import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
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
    const rest = text.slice(brace + 1);
    const sep = /^\s*\r?\n/.test(rest) ? "" : `${eol}${indentUnit(depth - 1)}`;
    return `${text.slice(0, brace + 1)}${eol}${block}${sep}${rest}`;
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

export function snapshot(file, versionsDir, stamp, label) {
  if (!existsSync(file)) return null;
  mkdirSync(versionsDir, { recursive: true });
  const dest = join(versionsDir, `${stamp}-${label}.jsonc`);
  copyFileSync(file, dest);
  return dest;
}

function sleep(ms) {
  const view = new Int32Array(new SharedArrayBuffer(4));
  Atomics.wait(view, 0, 0, ms);
}

const RETRYABLE = new Set(["EPERM", "EBUSY", "EACCES"]);

export function atomicWrite(file, text, opts = {}) {
  const retries = Math.max(1, opts.retries ?? 5);
  const delayMs = Math.max(0, opts.delayMs ?? 40);
  const rename = opts._rename ?? renameSync;
  const tmp = `${file}.tmp`;
  writeFileSync(tmp, text, "utf8");

  let lastError;
  for (let attempt = 0; attempt < retries; attempt += 1) {
    try {
      rename(tmp, file);
      try { unlinkSync(tmp); } catch { /* already moved */ }
      return;
    } catch (error) {
      lastError = error;
      if (!RETRYABLE.has(error.code) || attempt === retries - 1) break;
      sleep(delayMs * 2 ** attempt);
    }
  }

  try { unlinkSync(tmp); } catch { /* nothing to clean */ }
  throw lastError;
}

const TIERS = ["fast", "medium", "heavy"];

function providerAndId(configId) {
  const parts = String(configId ?? "").split("/");
  return { provider: parts[0], id: parts.slice(1).join("/"), parts };
}

function resolvesInCatalog(model, catalog) {
  const { provider, id, parts } = providerAndId(model);
  if (parts.length !== 2) return false;
  return (catalog?.models ?? []).some((entry) => entry.provider === provider
    && (entry.id === id || (!entry.id.endsWith("-free") && `${entry.id}-free` === id)));
}

export function validateCandidate({ text, plan, catalog, before }) {
  const errors = [];
  const target = providerAndId(plan?.tierConfig?.model);

  if (target.parts.length !== 2) {
    errors.push(`double or missing provider prefix: ${plan?.tierConfig?.model}`);
  }

  let parsed;
  try {
    parsed = parseJsonc(text);
  } catch (error) {
    errors.push(`parse failed: ${error.message}`);
    return errors;
  }

  const preset = parsed?.presets?.[plan.preset];
  if (!preset) {
    errors.push(`generated preset missing: ${plan.preset}`);
  } else {
    for (const tier of TIERS) {
      if (!preset[tier]?.model) errors.push(`generated tier missing: ${tier}`);
    }
  }

  // Only the target tier is generated; the other two are copied verbatim from
  // the baseline preset and are not regenerated here.
  const generated = [plan?.tierConfig?.model, preset?.[plan?.tier]?.model];
  for (const candidate of plan?.tierConfig?.candidates ?? []) generated.push(candidate.model);
  for (const model of generated) {
    if (typeof model !== "string") continue;
    if (!resolvesInCatalog(model, catalog)) errors.push(`model not in catalog: ${model}`);
  }

  const baseRatio = Number(plan?.baseline?.costRatio ?? 2);
  const ratioCeiling = baseRatio * (1 + Number(plan?.pct ?? 0) / 100) + 0.05;
  if (Number(plan?.tierConfig?.costRatio) > ratioCeiling) {
    errors.push(`costRatio above ceiling: ${plan.tierConfig.costRatio} > ${ratioCeiling.toFixed(2)}`);
  }

  if (before && outsideText(before) !== outsideText(text)) {
    errors.push("bytes outside the managed regions changed");
  }

  return errors;
}

function readRegionEntries(text, name) {
  const found = findRegion(text, name);
  if (!found) return {};
  const interior = text.slice(found.openEnd, found.closeStart).trim();
  if (!interior) return {};
  return parseJsonc(`{${interior}}`) ?? {};
}

function renderRegion(name, entries, eol) {
  return Object.keys(entries).sort().map((key) => (name === "presets"
    ? renderPresetEntry(key, entries[key], eol)
    : renderFallbackEntry(key, entries[key], eol))).join("");
}

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object") {
    const out = {};
    for (const key of Object.keys(value).sort()) out[key] = canonical(value[key]);
    return out;
  }
  return value;
}

// Stronger than a byte comparison: every key that existed before must still
// exist, unchanged, apart from the managed names this run adds.
export function assertPreserved(beforeText, afterText, managedName) {
  const strip = (text) => {
    let doc;
    try { doc = parseJsonc(text); } catch { return null; }
    const copy = canonical(doc ?? {});
    if (copy.presets && managedName in copy.presets) delete copy.presets[managedName];
    if (copy.fallback?.presets && managedName in copy.fallback.presets) delete copy.fallback.presets[managedName];
    // Regions the skill had to create are structural, not user content.
    if (copy.presets && Object.keys(copy.presets).length === 0) delete copy.presets;
    if (copy.fallback?.presets && Object.keys(copy.fallback.presets).length === 0) delete copy.fallback.presets;
    if (copy.fallback && Object.keys(copy.fallback).length === 0) delete copy.fallback;
    return JSON.stringify(copy);
  };
  const before = strip(beforeText);
  const after = strip(afterText);
  if (before === null || after === null) return [];
  return before === after ? [] : ["hand-written content outside the managed regions changed"];
}

const LOCK_STALE_MS = 10 * 60 * 1000;

function acquireLock(lockFile) {
  if (!lockFile) return () => {};
  mkdirSync(dirname(lockFile), { recursive: true });
  try {
    writeFileSync(lockFile, `${process.pid} ${new Date().toISOString()}`, { flag: "wx" });
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    let stale = false;
    try { stale = Date.now() - statSync(lockFile).mtimeMs > LOCK_STALE_MS; } catch { stale = true; }
    if (!stale) throw new Error(`another router-tune run holds the lock: ${lockFile}`);
    unlinkSync(lockFile);
    writeFileSync(lockFile, `${process.pid} ${new Date().toISOString()}`, { flag: "wx" });
  }
  return () => { try { unlinkSync(lockFile); } catch { /* already released */ } };
}

export function applyPlan({ paths, plan, catalog, stamp }) {
  const file = paths.overrideFile;
  const release = acquireLock(paths.lockFile ?? join(paths.profilesDir, ".router-tune.lock"));

  try {
    const existed = existsSync(file);
    const before = existed ? readFileSync(file, "utf8") : "{\r\n}\r\n";
    const backup = snapshot(file, paths.versionsDir, stamp, plan.preset);

    const baselineDir = dirname(paths.baselineFile);
    const absentMarker = join(baselineDir, "absent");
    if (!existsSync(paths.baselineFile) && !existsSync(absentMarker)) {
      mkdirSync(baselineDir, { recursive: true });
      if (existed) copyFileSync(file, paths.baselineFile);
      else writeFileSync(absentMarker, "the override file did not exist when the baseline was captured\n", "utf8");
    }

    const baselineText = ensureRegions(before);
    const eol = detectEol(baselineText);

    // Accumulate: a second profile must never erase the first.
    const presets = readRegionEntries(baselineText, "presets");
    presets[plan.preset] = plan.presetBody;
    const fallbacks = readRegionEntries(baselineText, "fallback");
    fallbacks[plan.preset] = plan.fallbackMapping ?? {};

    let text = replaceRegion(baselineText, "presets", renderRegion("presets", presets, eol));
    text = replaceRegion(text, "fallback", renderRegion("fallback", fallbacks, eol));

    atomicWrite(file, text);

    const written = readFileSync(file, "utf8");
    const errors = validateCandidate({ text: written, plan, catalog, before: baselineText });
    errors.push(...assertPreserved(before, written, plan.preset));

    if (errors.length > 0) {
      if (backup) atomicWrite(file, readFileSync(backup, "utf8"));
      else if (existsSync(file)) unlinkSync(file);
      throw new Error(`write rejected: ${errors.join("; ")}`);
    }

    return { file, backup };
  } finally {
    release();
  }
}

