import { createHash } from "node:crypto";
import { selectWinner, rankOf } from "./rank.mjs";

const TIERS = ["fast", "medium", "heavy"];

export function slugify(text, max = 40) {
  const slug = String(text)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug.slice(0, max).replace(/-+$/g, "");
}

export function clampPct(pct) {
  const value = Number(pct);
  if (!Number.isFinite(value) || value < 0) throw new Error(`pct must be a non-negative number, got ${pct}`);
  return Math.round(Math.min(value, 500) * 10) / 10;
}

export function presetName({ focus, pct, existing = [] }) {
  const slug = slugify(focus) || "general";
  const band = pct === 0 ? "goal" : `q${String(pct).replace(".", "_")}`;
  const stem = `mix-${slug}-${band}`.slice(0, 40).replace(/-+$/g, "");
  if (!existing.includes(stem)) return stem;
  for (let n = 2; n < 100; n += 1) {
    const candidate = `${stem.slice(0, 38)}-${n}`;
    if (!existing.includes(candidate)) return candidate;
  }
  throw new Error("too many presets with the same name");
}

function providerOf(configId) {
  const index = String(configId ?? "").indexOf("/");
  return index === -1 ? "" : configId.slice(0, index);
}

function catalogIdOf(configId) {
  const index = String(configId ?? "").indexOf("/");
  return index === -1 ? String(configId ?? "") : configId.slice(index + 1);
}

function stableStringify(value) {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${stableStringify(value[k])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

export function planHash(plan) {
  return createHash("sha256").update(stableStringify(plan)).digest("hex").slice(0, 12);
}

export function buildPlan(input) {
  const {
    request, focus, tier = "medium", activePreset = "myopencode-mix",
    presets, fallbackPresets = {}, models, rows,
    catalogFetchedAt, catalogSha256,
  } = input;

  const pct = clampPct(input.pct);
  const baselinePreset = presets?.[activePreset];
  if (!baselinePreset) throw new Error(`active preset not found: ${activePreset}`);
  const baselineTier = baselinePreset[tier];
  if (!baselineTier?.model) throw new Error(`tier not found in preset ${activePreset}: ${tier}`);

  const baselineId = catalogIdOf(baselineTier.model);
  const baselineProvider = providerOf(baselineTier.model);
  const baseline = models.find((m) => m.id === baselineId && m.provider === baselineProvider)
    ?? models.find((m) => m.id === baselineId);
  if (!baseline) throw new Error(`baseline model not in catalog: ${baselineTier.model}`);
  if (rankOf(rows, baselineId) === -1) {
    throw new Error(`baseline model is not ranked: ${baselineId}. Add it to references/quality-ranking.md before planning.`);
  }

  const selection = selectWinner({ models, baseline, pct, focus, rows });
  const existing = Object.keys(presets);

  if (!selection.winner) {
    return {
      blocked: selection.reason,
      request,
      preset: presetName({ focus, pct, existing }),
      rungs: selection.rungs,
      baseline: { configId: baseline.configId, blendUsd: baseline.blendUsd, costRatio: Number(baselineTier.costRatio ?? 2) },
      pct,
      focus,
      catalogFetchedAt,
      catalogSha256,
    };
  }

  const winner = selection.winner;
  const baseRatio = Number(baselineTier.costRatio ?? 2);
  const tierConfig = {
    model: winner.configId,
    ...(baselineTier.variant ? { variant: baselineTier.variant } : {}),
    costRatio: Math.max(baseRatio, Math.round(baseRatio * (winner.blendUsd / baseline.blendUsd) * 10) / 10),
    ...(baselineTier.steps ? { steps: baselineTier.steps } : {}),
    description: `${focus} focus, +${pct}% ceiling vs ${baselineId}; ranked above baseline.`,
    whenToUse: Array.isArray(baselineTier.whenToUse) ? baselineTier.whenToUse : [],
    candidates: selection.candidates.map((c) => ({
      model: c.configId,
      costRatio: Math.max(1, Math.round(baseRatio * (c.blendUsd / baseline.blendUsd) * 10) / 10),
    })),
  };

  const presetBody = {};
  for (const name of TIERS) {
    presetBody[name] = name === tier ? tierConfig : { ...baselinePreset[name] };
  }

  const preset = presetName({ focus, pct, existing });

  return {
    request,
    preset,
    tier,
    pct,
    focus,
    catalogFetchedAt,
    catalogSha256,
    baseline: { configId: baseline.configId, blendUsd: baseline.blendUsd, costRatio: baseRatio },
    winner: {
      configId: winner.configId,
      blendUsd: winner.blendUsd,
      deltaPct: Math.round((winner.blendUsd / baseline.blendUsd - 1) * 1000) / 10,
      burnPct: winner.monthlyUsage ? Math.round((winner.blendUsd / winner.monthlyUsage) * 10000) / 100 : null,
    },
    tierConfig,
    presetBody,
    fallbackMapping: fallbackPresets?.[activePreset] ?? { opencode: [activePreset], "opencode-go": [activePreset] },
    activate: `/preset ${preset}`,
    reset: `/preset ${activePreset}`,
    warnings: [],
  };
}
