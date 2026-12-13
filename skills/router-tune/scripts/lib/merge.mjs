import { existsSync, readFileSync } from "node:fs";
import { parseJsonc } from "./jsonc.mjs";

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

// Mirrors the router plugin's deepMerge: objects recurse, arrays and scalars
// are replaced wholesale, and null removes an inherited key.
export function deepMergeObjects(lower, upper) {
  const base = isPlainObject(lower) ? lower : {};
  const patch = isPlainObject(upper) ? upper : {};
  const out = {};

  for (const key of Object.keys(base)) out[key] = base[key];

  for (const key of Object.keys(patch)) {
    const value = patch[key];
    if (value === null) {
      delete out[key];
    } else if (isPlainObject(value) && isPlainObject(out[key])) {
      out[key] = deepMergeObjects(out[key], value);
    } else {
      out[key] = value;
    }
  }

  return out;
}

function readOptional(file) {
  if (!file || !existsSync(file)) return null;
  return parseJsonc(readFileSync(file, "utf8"));
}

// The project override deep-merges over the global one, exactly as the plugin
// layers them. Baseline tiers are copied from this merged view so a repo-scoped
// project file is respected.
export function readPresetSources(globalFile, projectFile) {
  const global = readOptional(globalFile) ?? {};
  const project = readOptional(projectFile) ?? {};

  const merged = deepMergeObjects(global, project);
  const fallbackMerged = deepMergeObjects(
    global.fallback?.presets ?? {},
    project.fallback?.presets ?? {},
  );

  return {
    presets: merged.presets ?? {},
    fallbackPresets: fallbackMerged,
    globalActivePreset: global.activePreset,
    projectDocument: project,
    globalDocument: global,
  };
}
