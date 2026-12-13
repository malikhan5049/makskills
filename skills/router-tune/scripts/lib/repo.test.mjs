import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { findRepoRoot, projectPaths } from "./repo.mjs";

test("walks up to the nearest directory containing .git", () => {
  const root = mkdtempSync(join(tmpdir(), "rt-"));
  mkdirSync(join(root, ".git"));
  const deep = join(root, "a", "b", "c");
  mkdirSync(deep, { recursive: true });
  assert.equal(findRepoRoot(deep, { homeDir: root + "-home" }), root);
});

test("returns null when no repo marker is found", () => {
  const dir = mkdtempSync(join(tmpdir(), "rt-none-"));
  assert.equal(findRepoRoot(dir, { homeDir: dir + "-home", maxDepth: 3 }), null);
});

test("projectPaths composes paths under .opencode", () => {
  const p = projectPaths("C:\\work\\repo");
  assert.ok(p.overrideFile.endsWith("opencode-model-router.overrides.jsonc"));
  assert.ok(p.profilesDir.endsWith(".opencode\\router-profiles") || p.profilesDir.endsWith(".opencode/router-profiles"));
  assert.equal(p.baselineFile.startsWith(p.profilesDir), true);
});
