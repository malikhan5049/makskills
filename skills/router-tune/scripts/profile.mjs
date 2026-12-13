import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { fetchCatalogs, loadLatestCatalog, saveCatalog, catalogSha256 } from "./lib/catalog.mjs";
import { parseRankingTable } from "./lib/rank.mjs";
import { buildPlan, planHash } from "./lib/plan.mjs";
import { findRepoRoot, projectPaths } from "./lib/repo.mjs";
import { readPresetSources } from "./lib/merge.mjs";
import { applyPlan, snapshot } from "./lib/profile-file.mjs";
import { parseJsonc } from "./lib/jsonc.mjs";
import { assessHazard, readGlobalState } from "./lib/state.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const RANKING_FILE = join(HERE, "..", "references", "quality-ranking.md");
const FIXTURE_CATALOG = join(HERE, "..", "fixtures", "catalog-sample.json");

const USAGE = `usage:
  profile.mjs catalog [--offline]
  profile.mjs plan "<request>" [--tier medium] [--pct 30] [--focus ui] [--json]
  profile.mjs apply --from-plan <hash>
  profile.mjs status [--json]
  profile.mjs list
  profile.mjs revert [preset]`;

function flag(argv, name, fallback = null) {
  const index = argv.indexOf(`--${name}`);
  return index === -1 ? fallback : argv[index + 1];
}

function has(argv, name) {
  return argv.includes(`--${name}`);
}

function stamp() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
}

function loadRows(deps) {
  if (deps.rowsOverride) return deps.rowsOverride;
  if (!existsSync(RANKING_FILE)) return [];
  return parseRankingTable(readFileSync(RANKING_FILE, "utf8"));
}

function loadCatalog(deps, paths) {
  if (deps.catalogOverride) return deps.catalogOverride;
  if (deps.dryRun) {
    if (!existsSync(FIXTURE_CATALOG)) throw new Error("dry run needs fixtures/catalog-sample.json");
    return { models: [], fetchedAt: "fixture", sha256: "fixture" };
  }
  return null;
}

async function resolveCatalog(deps, paths) {
  const injected = loadCatalog(deps, paths);
  if (injected) return injected;

  if (has(process.argv.slice(2), "offline") || deps.offline) {
    const latest = loadLatestCatalog(paths.profilesDir);
    if (!latest) throw new Error("offline requested but no cached catalog exists");
    if (latest.ageHours > 168) throw new Error(`offline catalog is ${Math.round(latest.ageHours)}h old (>7d); run without --offline`);
    return { ...latest.catalog, sha256: catalogSha256(latest.catalog) };
  }

  const catalog = await fetchCatalogs({ fetchImpl: deps.fetchImpl });
  saveCatalog(paths.profilesDir, catalog);
  return catalog;
}

function pendingPath(paths) {
  return join(paths.profilesDir, ".pending-plan.json");
}

async function cmdPlan(argv, deps) {
  const request = argv.find((arg, i) => i > 0 && !arg.startsWith("--") && !String(argv[i - 1]).startsWith("--"));
  if (!request) return { code: 2, stdout: "", stderr: `${USAGE}\nplan needs a request in quotes` };

  const repoRoot = deps.repoRoot ?? findRepoRoot(deps.cwd ?? process.cwd(), { homeDir: deps.homeDir ?? homedir() });
  if (!repoRoot) return { code: 2, stdout: "", stderr: "not inside a repository (no .git found)" };

  const paths = projectPaths(repoRoot);
  const globalFile = deps.globalFile ?? join(deps.homeDir ?? homedir(), ".config", "opencode", "opencode-model-router.overrides.jsonc");
  const sources = deps.presetsOverride
    ? { presets: deps.presetsOverride, fallbackPresets: {}, globalActivePreset: undefined }
    : readPresetSources(globalFile, paths.overrideFile);
  const state = deps.stateOverride ?? readGlobalState(deps.homeDir ?? homedir());
  const activePreset = deps.activePreset ?? state.activePreset ?? sources.globalActivePreset ?? "myopencode-mix";

  const catalog = await resolveCatalog(deps, paths);
  const rows = loadRows(deps);
  const requestedPct = request.match(/(\d+(?:\.\d+)?)\s*%/);
  const focusFromRequest = request.replace(/\s*\+?\d+(?:\.\d+)?\s*%/g, "").trim();
  const focus = flag(argv, "focus") ?? (focusFromRequest || request);
  const pct = flag(argv, "pct", requestedPct ? requestedPct[1] : "0");
  const tier = flag(argv, "tier", "medium");

  let plan;
  try {
    plan = buildPlan({
      request, focus, pct, tier, activePreset,
      presets: sources.presets, fallbackPresets: sources.fallbackPresets,
      models: catalog.models, rows,
      catalogFetchedAt: catalog.fetchedAt, catalogSha256: catalog.sha256,
    });
  } catch (error) {
    return { code: 3, stdout: "", stderr: error.message };
  }

  if (plan.blocked) {
    const body = has(argv, "json")
      ? JSON.stringify(plan, null, 2)
      : renderBlocked(plan);
    return { code: 0, stdout: body, stderr: "" };
  }

  const full = { ...plan, hash: planHash({ ...plan, request: undefined }) };
  if (!deps.dryRun) {
    // plan persists the pending plan, never the override file.
    mkdirSync(paths.profilesDir, { recursive: true });
    writeFileSync(pendingPath(paths), JSON.stringify(full, null, 2), "utf8");
  }

  return { code: 0, stdout: has(argv, "json") ? JSON.stringify(full, null, 2) : renderHuman(full), stderr: "" };
}

function money(n) {
  return `$${Number(n).toFixed(3)}`;
}

function renderBlocked(plan) {
  const lines = [
    `No genuine upgrade under the +${plan.pct}% ceiling for preset ${plan.preset}.`,
    `Baseline: ${plan.baseline.configId} at ${money(plan.baseline.blendUsd)}/1M blended.`,
    "Closest real upgrades:",
  ];
  for (const rung of plan.rungs) {
    lines.push(`  +${rung.deltaPct}%  ${rung.model.configId}  ${money(rung.model.blendUsd)}/1M`);
  }
  lines.push("Nothing was written.");
  return lines.join("\n");
}

function renderHuman(plan) {
  const lines = [
    `preset:   ${plan.preset}`,
    `tier:     ${plan.tier}   ceiling +${plan.pct}%`,
    `baseline: ${plan.baseline.configId} @ ${money(plan.baseline.blendUsd)}/1M`,
    `winner:   ${plan.tierConfig.model} @ ${money(plan.winner.blendUsd)}/1M (${plan.winner.deltaPct >= 0 ? "+" : ""}${plan.winner.deltaPct}%)`,
    `costRatio: ${plan.tierConfig.costRatio}   go allowance: ${plan.winner.burnPct === null ? "n/a" : `${plan.winner.burnPct}% per 1M`}`,
    `activate: ${plan.activate}`,
    `return:   ${plan.reset}`,
    "",
    "After applying: /router-reload, then /preset " + plan.preset + ", then /router models.",
    `hash: ${plan.hash}`,
  ];
  return lines.join("\n");
}

async function cmdApply(argv, deps) {
  const fromPlan = flag(argv, "from-plan");
  if (!fromPlan) return { code: 2, stdout: "", stderr: `${USAGE}\napply needs --from-plan <hash>` };

  const repoRoot = deps.repoRoot ?? findRepoRoot(deps.cwd ?? process.cwd(), { homeDir: deps.homeDir ?? homedir() });
  if (!repoRoot) return { code: 2, stdout: "", stderr: "not inside a repository (no .git found)" };
  const paths = projectPaths(repoRoot);

  const pending = pendingPath(paths);
  if (!existsSync(pending)) {
    return { code: 3, stdout: "", stderr: "stale plan: no pending plan; run plan first" };
  }

  const plan = JSON.parse(readFileSync(pending, "utf8"));
  const { hash, ...rest } = plan;
  const current = planHash({ ...rest, request: undefined });
  if (hash !== fromPlan || current !== hash) {
    return { code: 3, stdout: "", stderr: `stale plan: hash mismatch (have ${hash}, expected ${fromPlan})` };
  }

  const latest = loadLatestCatalog(paths.profilesDir);
  const stored = latest?.catalog;
  const catalog = deps.catalogOverride
    ?? (stored
      ? {
        fetchedAt: stored.fetchedAt,
        models: stored.models,
        sha256: stored.sha256 ?? catalogSha256({ fetchedAt: stored.fetchedAt, models: stored.models }),
      }
      : null);
  if (!catalog || catalog.sha256 !== plan.catalogSha256) {
    return { code: 3, stdout: "", stderr: "stale plan: catalog changed since the plan was made; re-run plan" };
  }

  try {
    applyPlan({ paths, plan, catalog, stamp: stamp() });
  } catch (error) {
    return { code: 3, stdout: "", stderr: error.message };
  }

  try { unlinkSync(pending); } catch { /* already gone */ }
  return { code: 0, stdout: `applied ${plan.preset} to ${paths.overrideFile}\n${plan.activate}\n${plan.reset}`, stderr: "" };
}

async function cmdStatus(argv, deps) {
  const repoRoot = deps.repoRoot ?? findRepoRoot(deps.cwd ?? process.cwd(), { homeDir: deps.homeDir ?? homedir() });
  if (!repoRoot) return { code: 2, stdout: "", stderr: "not inside a repository (no .git found)" };
  const paths = projectPaths(repoRoot);
  const globalFile = deps.globalFile ?? join(deps.homeDir ?? homedir(), ".config", "opencode", "opencode-model-router.overrides.jsonc");
  const sources = deps.presetsOverride
    ? { presets: deps.presetsOverride, fallbackPresets: {} }
    : readPresetSources(globalFile, paths.overrideFile);
  const state = deps.stateOverride ?? readGlobalState(deps.homeDir ?? homedir());
  const assessment = assessHazard({
    activePreset: state.activePreset,
    activeMode: state.activeMode,
    mergedPresetNames: Object.keys(sources.presets ?? {}),
    unreadable: state.error,
    resetName: deps.activePreset ?? sources.globalActivePreset ?? "myopencode-mix",
  });

  if (has(argv, "json")) {
    return { code: 0, stdout: JSON.stringify({ ...assessment, activePreset: state.activePreset, activeMode: state.activeMode }, null, 2), stderr: "" };
  }
  return { code: 0, stdout: `${assessment.level}: ${assessment.message}`, stderr: "" };
}

async function cmdList(argv, deps) {
  const repoRoot = deps.repoRoot ?? findRepoRoot(deps.cwd ?? process.cwd(), { homeDir: deps.homeDir ?? homedir() });
  if (!repoRoot) return { code: 2, stdout: "", stderr: "not inside a repository (no .git found)" };
  const paths = projectPaths(repoRoot);
  if (!existsSync(paths.versionsDir)) return { code: 0, stdout: "no versions yet", stderr: "" };
  const names = readdirSync(paths.versionsDir).filter((n) => n.endsWith(".jsonc")).sort();
  return { code: 0, stdout: names.length ? names.join("\n") : "no versions yet", stderr: "" };
}

async function cmdRevert(argv, deps) {
  const repoRoot = deps.repoRoot ?? findRepoRoot(deps.cwd ?? process.cwd(), { homeDir: deps.homeDir ?? homedir() });
  if (!repoRoot) return { code: 2, stdout: "", stderr: "not inside a repository (no .git found)" };
  const paths = projectPaths(repoRoot);
  const state = deps.stateOverride ?? readGlobalState(deps.homeDir ?? homedir());
  const wanted = argv[1] && !argv[1].startsWith("--") ? argv[1] : null;
  const reset = `/preset ${deps.activePreset ?? "myopencode-mix"}`;

  const filePresets = existsSync(paths.overrideFile)
    ? Object.keys(parseJsonc(readFileSync(paths.overrideFile, "utf8"))?.presets ?? {})
    : [];
  const removesActive = Boolean(state.activePreset)
    && filePresets.includes(state.activePreset)
    && (!wanted || state.activePreset === wanted);
  if (removesActive) {
    return { code: 3, stdout: "", stderr: `refusing to remove ${state.activePreset} while it is the active preset; run ${reset} first` };
  }

  // Keep the current file recoverable before replacing it.
  snapshot(paths.overrideFile, paths.versionsDir, stamp(), `pre-revert-${wanted ?? "baseline"}`);
  const baselineDir = join(paths.profilesDir, "baseline");

  if (wanted && existsSync(paths.versionsDir)) {
    const match = readdirSync(paths.versionsDir)
      .filter((n) => n.endsWith(`-${wanted}.jsonc`))
      .sort()
      .pop();
    if (match) {
      const { atomicWrite } = await import("./lib/profile-file.mjs");
      atomicWrite(paths.overrideFile, readFileSync(join(paths.versionsDir, match), "utf8"));
      return { code: 0, stdout: `restored ${wanted} from ${match}\n/router-reload\n${reset}`, stderr: "" };
    }
  }

  if (existsSync(paths.baselineFile)) {
    copyFileSync(paths.baselineFile, paths.overrideFile);
    return { code: 0, stdout: `reverted ${paths.overrideFile} to baseline\n/router-reload`, stderr: "" };
  }
  if (existsSync(join(baselineDir, "absent"))) {
    if (existsSync(paths.overrideFile)) unlinkSync(paths.overrideFile);
    return { code: 0, stdout: `removed ${paths.overrideFile} (it did not exist before this skill)\n/router-reload`, stderr: "" };
  }
  return { code: 3, stdout: "", stderr: "no baseline captured yet; nothing to revert to" };
}

async function cmdCatalog(argv, deps) {
  const repoRoot = deps.repoRoot ?? findRepoRoot(deps.cwd ?? process.cwd(), { homeDir: deps.homeDir ?? homedir() });
  if (!repoRoot) return { code: 2, stdout: "", stderr: "not inside a repository (no .git found)" };
  const paths = projectPaths(repoRoot);
  let catalog;
  try {
    catalog = await resolveCatalog({ ...deps, offline: has(argv, "offline") }, paths);
  } catch (error) {
    return { code: 3, stdout: "", stderr: error.message };
  }
  const lines = catalog.models.map((m) => `${m.configId}\t${m.provider}\t${money(m.blendUsd)}\t${m.context}`);
  return { code: 0, stdout: lines.join("\n"), stderr: "" };
}

export async function dispatch(argv, deps = {}) {
  const [command, ...rest] = argv;
  switch (command) {
    case "plan": return cmdPlan(["plan", ...rest], deps);
    case "apply": return cmdApply(["apply", ...rest], deps);
    case "status": return cmdStatus(["status", ...rest], deps);
    case "list": return cmdList(["list", ...rest], deps);
    case "revert": return cmdRevert(["revert", ...rest], deps);
    case "catalog": return cmdCatalog(["catalog", ...rest], deps);
    default:
      return { code: 2, stdout: "", stderr: USAGE };
  }
}

const invokedDirectly = process.argv[1] && process.argv[1].endsWith("profile.mjs");
if (invokedDirectly) {
  const out = await dispatch(process.argv.slice(2));
  if (out.stdout) process.stdout.write(`${out.stdout}\n`);
  if (out.stderr) process.stderr.write(`${out.stderr}\n`);
  process.exitCode = out.code;
}


