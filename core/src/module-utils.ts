import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

import { parse as parseYaml } from "yaml";

import { SchemaValidationError } from "./errors.js";
import type { ModuleMeta, Scene, SceneNode } from "./model.js";
import { moduleDirectory } from "./model.js";
import type { RepositoryIndex } from "./repository-index.js";
import { validateAgainstSchema } from "./schema.js";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function moduleForNode(node: SceneNode, repositories: RepositoryIndex): ModuleMeta {
  return repositories.moduleForNode(node).module;
}
export function readYamlObject(path: string): Record<string, unknown> {
  if (!existsSync(path)) return {};
  const parsed = parseYaml(readFileSync(path, "utf8"));
  if (parsed === null || parsed === undefined) return {};
  if (!isRecord(parsed)) {
    throw new SchemaValidationError(`Expected a YAML mapping: ${path}`);
  }
  return parsed;
}

export function readValues(
  module: ModuleMeta,
  node: SceneNode,
  scene: Scene,
  validate = true,
): Record<string, unknown> {
  const moduleDir = moduleDirectory(module);
  const values: Record<string, unknown> = {};
  if (module.paramsDefaults) {
    Object.assign(values, readYamlObject(join(moduleDir, module.paramsDefaults)));
  }
  if (typeof node.config === "string") {
    const sceneDir = scene.path ? dirname(scene.path) : process.cwd();
    Object.assign(values, readYamlObject(resolve(sceneDir, node.config)));
  } else if (node.config && typeof node.config === "object") {
    Object.assign(values, node.config);
  }
  if (validate && module.paramsSchema) {
    const schemaPath = join(moduleDir, module.paramsSchema);
    const schema = JSON.parse(readFileSync(schemaPath, "utf8")) as object;
    validateAgainstSchema(values, schema, `${module.name} params`);
  }
  return values;
}
