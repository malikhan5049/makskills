import { test } from "node:test";
import assert from "node:assert/strict";
import { parseRankingTable, rankOf, selectWinner } from "./rank.mjs";

const rows = parseRankingTable(`| id | rank | ui | general |
| --- | --- | --- | --- |
| deepseek-v4.1-flash | 50 | 0 | 0 |
| glm-5.3 | 80 | 1 | 1 |
| kimi-k3 | 90 | 1 | 1 |`);

const model = (id, inUsd, outUsd, extra = {}) => ({
  provider: "opencode-go", id, configId: `opencode-go/${id}`, inUsd, outUsd,
  blendUsd: Math.round((0.25 * inUsd + 0.75 * outUsd) * 1e6) / 1e6,
  context: 128000, tools: true, modalities: ["text"],
  ...extra,
});

test("parses the ranking table and default-ranks unknown ids as -1", () => {
  assert.equal(rankOf(rows, "glm-5.3"), 80);
  assert.equal(rankOf(rows, "who-is-this"), -1);
});

test("picks the highest-ranked model under the ceiling", () => {
  const models = [model("deepseek-v4.1-flash", 0.3, 1.2), model("glm-5.3", 0.56, 1.76)];
  const out = selectWinner({
    models, baseline: models[0], pct: 50, focus: "general", rows,
  });
  assert.equal(out.winner.id, "glm-5.3");
});

test("returns rungs instead of a placebo when nothing beats the baseline in budget", () => {
  const models = [model("deepseek-v4.1-flash", 0.12, 0.48), model("glm-5.3", 0.56, 1.76)];
  const out = selectWinner({ models, baseline: models[0], pct: 30, focus: "general", rows });
  assert.equal(out.winner, undefined);
  assert.equal(out.rungs.length, 1);
  assert.equal(out.rungs[0].model.id, "glm-5.3");
  assert.ok(out.rungs[0].deltaPct > 200);
});

test("never selects a model ranked at or below the baseline", () => {
  const models = [model("glm-5.3", 0.56, 1.76), model("deepseek-v4.1-flash", 0.3, 1.2)];
  const out = selectWinner({ models, baseline: models[0], pct: 50, focus: "general", rows });
  assert.equal(out.winner, undefined);
});

test("excludes models with too little context or no tool support", () => {
  const filterRows = parseRankingTable(`| id | rank | ui | general |
| --- | --- | --- | --- |
| base | 50 | 0 | 0 |
| tiny | 90 | 0 | 0 |
| notools | 90 | 0 | 0 |`);
  const models = [
    model("base", 0.1, 0.1),
    model("tiny", 0.1, 0.1, { context: 4000 }),
    model("notools", 0.1, 0.1, { tools: false }),
  ];
  const out = selectWinner({ models, baseline: models[0], pct: 50, focus: "general", rows: filterRows });
  assert.equal(out.winner, undefined);
  assert.equal(out.rungs.length, 0);
});

test("ui focus credits image input when ranks tie", () => {
  const tieRows = parseRankingTable(`| id | rank | ui | general |
| --- | --- | --- | --- |
| base | 50 | 0 | 0 |
| vision | 50 | 0 | 0 |
| novision | 50 | 0 | 0 |`);
  const models = [
    model("base", 0.1, 0.1),
    model("novision", 0.1, 0.1),
    model("vision", 0.1, 0.1, { modalities: ["text", "image/png"] }),
  ];
  const out = selectWinner({ models, baseline: models[0], pct: 20, focus: "ui", rows: tieRows });
  assert.equal(out.winner.id, "vision");
});

test("excludes models that train on your data", () => {
  const models = [
    model("deepseek-v4.1-flash", 0.15, 0.6),
    model("contrib", 0.1, 0.2, { training: true }),
  ];
  const trainRows = parseRankingTable(`| id | rank | ui | general |
| --- | --- | --- | --- |
| deepseek-v4.1-flash | 50 | 0 | 0 |
| contrib | 90 | 0 | 0 |`);
  const out = selectWinner({ models, baseline: models[0], pct: 200, focus: "general", rows: trainRows });
  assert.equal(out.winner, undefined);
});

test("excludes models whose privacy flags are unknown", () => {
  const models = [
    model("deepseek-v4.1-flash", 0.15, 0.6, { training: false }),
    model("opaque", 0.1, 0.2, { trainingKnown: false }),
  ];
  const rows2 = parseRankingTable(`| id | rank | ui | general |
| --- | --- | --- | --- |
| deepseek-v4.1-flash | 50 | 0 | 0 |
| opaque | 90 | 0 | 0 |`);
  const out = selectWinner({ models, baseline: models[0], pct: 300, focus: "general", rows: rows2 });
  assert.equal(out.winner, undefined);
});
