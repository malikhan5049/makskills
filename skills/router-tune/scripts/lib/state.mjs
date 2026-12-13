import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { parseJsonc } from "./jsonc.mjs";

const STATE_FILENAME = "opencode-model-router.state.json";
const CONFLICTING_MODES = new Set(["budget", "quality"]);

export function readGlobalState(homeDir = homedir()) {
  const path = join(homeDir, ".config", "opencode", STATE_FILENAME);
  if (!existsSync(path)) return { path };

  try {
    const data = parseJsonc(readFileSync(path, "utf8")) ?? {};
    return {
      path,
      ...(typeof data.activePreset === "string" ? { activePreset: data.activePreset } : {}),
      ...(typeof data.activeMode === "string" ? { activeMode: data.activeMode } : {}),
      ...(typeof data.enforcementMode === "string" ? { enforcementMode: data.enforcementMode } : {}),
    };
  } catch {
    return { path };
  }
}

// The state file is global-only and wins over every override file. A preset that
// exists only in one repository therefore breaks routing in every other one: the
// plugin drops the whole override layer, silently.
export function assessHazard({ activePreset, activeMode, mergedPresetNames = [] } = {}) {
  if (activePreset && !mergedPresetNames.includes(activePreset)) {
    return {
      level: "hazard",
      message: `activePreset "${activePreset}" is not defined in this repository; the router is dropping the whole override layer here. Run /preset myopencode-mix (or another preset defined here).`,
    };
  }

  if (activeMode && CONFLICTING_MODES.has(activeMode)) {
    return {
      level: "warn",
      message: `routing mode "${activeMode}" is active and will override preset tier defaults; use /budget normal if the preset should decide.`,
    };
  }

  return {
    level: "ok",
    message: activePreset
      ? `activePreset "${activePreset}" resolves here.`
      : "no active preset is pinned; the override files decide.",
  };
}
