import { existsSync } from "node:fs";
import { dirname, join, parse, resolve } from "node:path";
import { homedir } from "node:os";

const REPO_MARKERS = [".git", ".hg", ".svn"];
const MAX_WALK_DEPTH = 16;

export function findRepoRoot(startDir, opts = {}) {
  const home = resolve(opts.homeDir ?? homedir());
  const maxDepth = opts.maxDepth ?? MAX_WALK_DEPTH;
  let dir = resolve(startDir);
  const root = parse(dir).root;

  for (let depth = 0; depth <= maxDepth; depth += 1) {
    if (REPO_MARKERS.some((marker) => existsSync(join(dir, marker)))) return dir;
    if (dir === home || dir === root) return null;
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }

  return null;
}

export function projectPaths(repoRoot) {
  const opencode = join(repoRoot, ".opencode");
  const profilesDir = join(opencode, "router-profiles");
  return {
    opencodeDir: opencode,
    overrideFile: join(opencode, "opencode-model-router.overrides.jsonc"),
    profilesDir,
    lockFile: join(profilesDir, ".router-tune.lock"),
    baselineFile: join(profilesDir, "baseline", "opencode-model-router.overrides.jsonc"),
    versionsDir: join(profilesDir, "versions"),
  };
}
