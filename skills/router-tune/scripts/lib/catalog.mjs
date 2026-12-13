import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const CATALOG_SOURCES = [
  { provider: "opencode-go", url: "https://opencode.ai/inference/go/v1/models" },
  { provider: "opencode", url: "https://opencode.ai/inference/v1/models" },
];

export function blendUsd(model) {
  // Rounded to 6 dp so price comparisons are stable: 0.25*0.3 + 0.75*1.2
  // otherwise yields 0.9749999999999999 and every `<=` boundary becomes a coin toss.
  return Math.round((0.25 * model.inUsd + 0.75 * model.outUsd) * 1e6) / 1e6;
}

export function resolveConfigId(provider, id) {
  return `${provider}/${id}`;
}

function inputModalities(item) {
  const raw = item.modalities?.input;
  if (!Array.isArray(raw)) return ["text"];
  return raw;
}

function monthlyUsageOf(item) {
  // Live shape: { go: 100, "go-plus": 200, "go-teams": 105 }. Older/flat
  // shapes gave a number. The $10 Go plan is the relevant meter here.
  const raw = item.go?.monthly_usage;
  if (typeof raw === "number") return raw;
  if (raw && typeof raw === "object") return raw.go ?? null;
  return null;
}

export function normalizeItems(provider, payload) {
  const rows = Array.isArray(payload?.data) ? payload.data : [];
  const out = [];

  for (const item of rows) {
    if (!item || item.type !== "chat") continue;
    const inUsd = item.cost?.text?.input?.price ?? 0;
    const outUsd = item.cost?.text?.output?.price ?? 0;
    const model = {
      provider,
      id: item.id,
      configId: resolveConfigId(provider, item.id),
      name: item.name ?? item.id,
      context: item.limit?.context ?? 0,
      tools: item.capabilities?.tools?.supported === true,
      reasoning: item.capabilities?.reasoning?.supported === true,
      modalities: inputModalities(item),
      inUsd,
      outUsd,
      monthlyUsage: monthlyUsageOf(item),
      training: item.go?.training === true,
      trainingKnown: item.go?.training !== undefined,
      zdr: item.go?.zdr ?? null,
      limitedRegions: item.go?.limited_regions === true,
      releaseDate: item.release_date ?? null,
    };
    out.push({ ...model, blendUsd: blendUsd(model) });
  }

  return out;
}

function stableStringify(value) {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value && typeof value === "object") {
    const keys = Object.keys(value).sort();
    return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(value[k])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

export function catalogSha256(catalog) {
  return createHash("sha256").update(stableStringify(catalog)).digest("hex");
}

export async function fetchCatalogs(opts = {}) {
  const fetchImpl = opts.fetchImpl ?? globalThis.fetch;
  const now = opts.now ?? (() => new Date());
  const models = [];

  for (const source of CATALOG_SOURCES) {
    const res = await fetchImpl(source.url, { headers: { accept: "application/json" } });
    if (!res.ok) throw new Error(`catalog fetch failed for ${source.provider}: HTTP ${res.status}`);
    const payload = await res.json();
    models.push(...normalizeItems(source.provider, payload));
  }

  const catalog = { fetchedAt: now().toISOString(), models };
  if (!models.some((m) => m.inUsd > 0 || m.outUsd > 0)) {
    throw new Error("catalog returned no prices; refusing to treat every model as free");
  }
  return { ...catalog, sha256: catalogSha256(catalog) };
}

function stampOf(iso) {
  return iso.replace(/[-:]/g, "").replace(/\..*$/, "").replace("T", "-");
}

export function saveCatalog(dir, catalog) {
  mkdirSync(dir, { recursive: true });
  const path = join(dir, `catalog-${stampOf(catalog.fetchedAt)}.json`);
  writeFileSync(path, `${JSON.stringify({ fetchedAt: catalog.fetchedAt, sha256: catalog.sha256, models: catalog.models }, null, 2)}\n`, "utf8");
  return path;
}

export function loadLatestCatalog(dir) {
  let names;
  try {
    names = readdirSync(dir).filter((n) => /^catalog-.*\.json$/.test(n)).sort();
  } catch {
    return null;
  }
  if (names.length === 0) return null;

  const path = join(dir, names[names.length - 1]);
  const catalog = JSON.parse(readFileSync(path, "utf8"));
  const ageHours = (Date.now() - statSync(path).mtimeMs) / 3_600_000;
  return { path, catalog, ageHours };
}
