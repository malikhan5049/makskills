const PROVIDER_ORDER = ["opencode-go", "opencode"];
const IMAGE_INPUT = "image/png";

export function parseRankingTable(markdown) {
  const lines = String(markdown).split(/\r?\n/).filter((line) => line.trim().startsWith("|"));
  if (lines.length < 2) return [];

  const cells = (line) => line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
  const header = cells(lines[0]).map((h) => h.toLowerCase());
  const idIndex = header.indexOf("id");
  const rankIndex = header.indexOf("rank");
  if (idIndex === -1 || rankIndex === -1) return [];

  const focusIndexes = header
    .map((name, index) => ({ name, index }))
    .filter(({ name, index }) => index !== idIndex && index !== rankIndex && name !== "notes" && name !== "updated" && name !== "family");

  const rows = [];
  for (const line of lines.slice(1)) {
    const values = cells(line);
    if (values.length < header.length) continue;
    if (/^-+$/.test(values[rankIndex])) continue;
    const rank = Number(values[rankIndex]);
    if (!Number.isFinite(rank)) continue;
    const focusWeights = {};
    for (const { name, index } of focusIndexes) {
      const weight = Number(values[index]);
      if (Number.isFinite(weight)) focusWeights[name] = weight;
    }
    rows.push({ id: values[idIndex], rank, focusWeights });
  }

  return rows;
}

export function rankOf(rows, id) {
  const row = rows.find((r) => r.id === id);
  return row ? row.rank : -1;
}

function effectiveRank(row, model, focus) {
  if (!row) return -1;
  const focusBonus = Number.isFinite(row.focusWeights?.[focus]) ? row.focusWeights[focus] : 0;
  const imageBonus = focus === "ui" && Array.isArray(model.modalities) && model.modalities.includes(IMAGE_INPUT) ? 1 : 0;
  return row.rank + focusBonus + imageBonus;
}

function catalogueId(model) {
  return model.id;
}

export function selectWinner({ models, baseline, pct, focus, rows, limit = 2 }) {
  const rowsById = new Map(rows.map((r) => [r.id, r]));
  const baselineRow = rowsById.get(catalogueId(baseline));
  const baselineRank = baselineRow ? effectiveRank(baselineRow, baseline, focus) : -1;
  const ceiling = Math.round(baseline.blendUsd * (1 + pct / 100) * 1e6) / 1e6;

  const eligible = [];
  for (const model of models) {
    if (model.id === baseline.id) continue;
    if (!model.tools) continue;
    if (model.training) continue;
    if (model.trainingKnown === false) continue;
    if ((model.context ?? 0) < (baseline.context ?? 0)) continue;
    if (!PROVIDER_ORDER.includes(model.provider)) continue;
    if (model.blendUsd > ceiling) continue;
    const rank = effectiveRank(rowsById.get(catalogueId(model)), model, focus);
    if (rank <= baselineRank) continue;
    eligible.push({ model, rank });
  }

  if (eligible.length === 0) {
    const rungs = [];
    for (const model of models) {
      if (model.id === baseline.id) continue;
      if (!model.tools) continue;
      if (model.training) continue;
      if (model.trainingKnown === false) continue;
      if ((model.context ?? 0) < (baseline.context ?? 0)) continue;
      if (!PROVIDER_ORDER.includes(model.provider)) continue;
      const rank = effectiveRank(rowsById.get(catalogueId(model)), model, focus);
      if (rank <= baselineRank) continue;
      rungs.push({
        model,
        deltaPct: Math.round((model.blendUsd / baseline.blendUsd - 1) * 1000) / 10,
      });
    }
    rungs.sort((a, b) => a.model.blendUsd - b.model.blendUsd);
    return { rungs: rungs.slice(0, 3), reason: "no-upgrade-in-budget" };
  }

  eligible.sort((a, b) => {
    if (b.rank !== a.rank) return b.rank - a.rank;
    if (b.model.blendUsd !== a.model.blendUsd) return b.model.blendUsd - a.model.blendUsd;
    return String(b.model.releaseDate ?? "").localeCompare(String(a.model.releaseDate ?? ""));
  });

  const winner = eligible[0].model;
  const candidates = eligible
    .slice(1)
    .filter((entry) => entry.model.blendUsd <= winner.blendUsd)
    .sort((a, b) => a.model.blendUsd - b.model.blendUsd)
    .slice(0, limit)
    .map((entry) => entry.model);

  return { winner, candidates };
}
