import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";

import { readValues } from "./module-utils.js";
import { expandScene } from "./expand.js";
import { resolveWorkflowParameters } from "./workflow-parameters.js";
import type { Scene } from "./model.js";
import type { RepositoryIndex } from "./repository-index.js";
import { moduleDirectory } from "./model.js";
import { validateDocument } from "./schema.js";

const TOOL_VERSION = (() => {
  try {
    const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as {
      version?: string;
    };
    return pkg.version ?? "0.0.0";
  } catch {
    return "0.0.0";
  }
})();

function hashDirectory(directory: string): string {
  const hash = createHash("sha256");
  const files: string[] = [];

  const walk = (current: string): void => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const path = join(current, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === ".git" || entry.name === ".snakemake" || entry.name === "results") {
          continue;
        }
        walk(path);
      } else if (entry.isFile()) {
        files.push(path);
      }
    }
  };

  walk(directory);
  for (const file of files.sort()) {
    hash.update(relative(directory, file).replaceAll("\\", "/"));
    hash.update("\0");
    hash.update(readFileSync(file));
    hash.update("\0");
  }
  return hash.digest("hex");
}

function hashValues(values: Record<string, unknown>): string {
  return createHash("sha256").update(JSON.stringify(values)).digest("hex");
}

function gitCommit(repoRoot: string): string {
  if (!existsSync(join(repoRoot, ".git"))) return "local";
  try {
    return execFileSync("git", ["-C", repoRoot, "rev-parse", "HEAD"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "local";
  }
}

export interface LockResult {
  path: string;
  modules: number;
}

export function writeLockfile(
  scene: Scene,
  repositories: RepositoryIndex,
  output = "grapevne.lock.json",
): LockResult {
  scene = expandScene(resolveWorkflowParameters(scene, repositories), repositories);
  const modules = scene.nodes.map((node) => {
    const { repository, module } = repositories.moduleForNode(node);
    const values = readValues(module, node, scene);
    return {
      name: module.name,
      repo: node.source.type === "github" ? node.source.repo : repository.manifest.name,
      manifest_version: 2,
      path: node.source.path,
      ref: node.source.ref.value,
      commit: repository.commit ?? gitCommit(repository.root),
      module_version: module.version,
      config_sha256: hashValues(values),
      content_sha256: hashDirectory(moduleDirectory(module)),
    };
  });

  const data = {
    lockfile_version: 1,
    tool_version: TOOL_VERSION,
    schema_version: 2,
    modules,
  };
  validateDocument(data, "lock", output);
  const path = resolve(output);
  writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  return { path, modules: modules.length };
}
