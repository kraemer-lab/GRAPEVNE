import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";

import { parse as parseYaml } from "yaml";

import { NotFoundError, SchemaValidationError } from "./errors.js";
import { SCHEMA_VERSION, validateDocument } from "./schema.js";

export interface Port {
  ref: string;
  label: string;
  optional: boolean;
  multiple: boolean;
  description?: string;
  datatype?: string;
  mapping?: { node: string; port: string };
}

export interface Output {
  ref: string;
  namespace: string;
  label?: string;
  mapping?: { node: string };
}

export interface ModuleMeta {
  schemaVersion: number;
  name: string;
  title: string;
  version: string;
  description: string;
  ports: Port[];
  outputs: Output[];
  paramsSchema?: string;
  paramsDefaults?: string;
  entrypoint: string;
  target?: string;
  environment?: string;
  scene?: string;
  resources: string[];
  scripts: string[];
  tests: string[];
  compatibility: Record<string, string>;
  path?: string;
}

export interface SceneRef {
  kind: "branch" | "tag" | "commit";
  value: string;
}

export interface SceneSource {
  type: "github" | "local";
  repo: string;
  manifest_version: number;
  path: string;
  ref: SceneRef;
}

export interface SceneNode {
  id: string;
  type: "module" | "source";
  name: string;
  source: SceneSource;
  config?: string | Record<string, unknown>;
  position?: { x: number; y: number };
  parentId?: string;
}

export interface SceneParameter {
  type: "string" | "number" | "boolean" | "file" | "folder" | "select";
  default?: unknown;
  description?: string;
  required?: boolean;
  options?: string[];
}

export interface Scene {
  schemaVersion: number;
  title?: string;
  lockfile?: string;
  parameters?: Record<string, SceneParameter>;
  nodes: SceneNode[];
  edges: Record<string, unknown>[];
  groups: Record<string, unknown>[];
  path?: string;
}

export interface RepoModule {
  path: string;
  version: string;
}

export interface RepoManifest {
  schemaVersion: number;
  name: string;
  title: string;
  description: string;
  maintainers: Record<string, string>[];
  modules: RepoModule[];
  path?: string;
}

export interface Repository {
  root: string;
  manifest: RepoManifest;
  modules: ModuleMeta[];
  commit?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !isArray(value);
}

function isArray(value: unknown): value is unknown[] {
  return Array.isArray(value);
}

function asString(value: unknown, field: string): string {
  if (typeof value !== "string" || value.length === 0) {
    throw new SchemaValidationError(`${field} must be a non-empty string`);
  }
  return value;
}

function readYaml(path: string): unknown {
  try {
    return parseYaml(readFileSync(path, "utf8"));
  } catch (error) {
    throw new SchemaValidationError(`Invalid YAML: ${path}`, { detail: String(error) });
  }
}

function safeChild(root: string, child: string, label: string): string {
  if (isAbsolute(child)) {
    throw new SchemaValidationError(`${label} must be relative: ${child}`);
  }
  const target = resolve(root, child);
  const rel = relative(root, target);
  if (rel.startsWith("..") || isAbsolute(rel)) {
    throw new SchemaValidationError(`${label} escapes module directory: ${child}`);
  }
  if (!existsSync(target)) {
    throw new SchemaValidationError(`${label} not found: ${child}`);
  }
  return target;
}

export function loadModule(moduleDir: string): ModuleMeta {
  const root = resolve(moduleDir);
  const moduleYaml = join(root, "module.yaml");
  if (!statSyncExists(moduleYaml)) {
    throw new SchemaValidationError(`module.yaml not found in ${root}`);
  }

  const document = readYaml(moduleYaml);
  if (!isRecord(document)) {
    throw new SchemaValidationError(`module.yaml must be a mapping: ${moduleYaml}`);
  }
  validateDocument(document, "module", moduleYaml);

  const ports = (document.ports as Record<string, unknown>[]).map((port) => ({
    ref: asString(port.ref, "port.ref"),
    label: asString(port.label, "port.label"),
    optional: port.optional === true,
    multiple: port.multiple === true,
    description: typeof port.description === "string" ? port.description : undefined,
    datatype: typeof port.datatype === "string" ? port.datatype : undefined,
    mapping: isRecord(port.mapping)
      ? {
          node: asString(port.mapping.node, "port.mapping.node"),
          port: asString(port.mapping.port, "port.mapping.port"),
        }
      : undefined,
  }));

  const refs = ports.map((port) => port.ref);
  if (new Set(refs).size !== refs.length) {
    throw new SchemaValidationError(`Duplicate port ref in ${moduleYaml}`, { detail: refs });
  }

  const outputs = (document.outputs as Record<string, unknown>[]).map((output) => ({
    ref: asString(output.ref, "output.ref"),
    namespace: asString(output.namespace, "output.namespace"),
    label: typeof output.label === "string" ? output.label : undefined,
    mapping: isRecord(output.mapping)
      ? { node: asString(output.mapping.node, "output.mapping.node") }
      : undefined,
  }));
  const namespaces = outputs.map((output) => output.namespace);
  if (new Set(namespaces).size !== namespaces.length) {
    throw new SchemaValidationError(`Duplicate output namespace in ${moduleYaml}`, {
      detail: namespaces,
    });
  }

  const params = isRecord(document.params) ? document.params : {};
  const module: ModuleMeta = {
    schemaVersion: document.schema_version as number,
    name: asString(document.name, "name"),
    title: asString(document.title, "title"),
    version: asString(document.version, "version"),
    description: typeof document.description === "string" ? document.description : "",
    ports,
    outputs,
    paramsSchema: typeof params.schema === "string" ? params.schema : undefined,
    paramsDefaults: typeof params.defaults === "string" ? params.defaults : undefined,
    entrypoint: asString(document.entrypoint, "entrypoint"),
    target: typeof document.target === "string" ? document.target : undefined,
    environment: typeof document.environment === "string" ? document.environment : undefined,
    scene: typeof document.scene === "string" ? document.scene : undefined,
    resources: stringList(document.resources),
    scripts: stringList(document.scripts),
    tests: stringList(document.tests),
    compatibility: isRecord(document.compatibility)
      ? Object.fromEntries(
          Object.entries(document.compatibility).filter(
            (entry): entry is [string, string] => typeof entry[1] === "string",
          ),
        )
      : {},
    path: moduleYaml,
  };

  safeChild(root, module.entrypoint, "entrypoint");
  if (module.environment) safeChild(root, module.environment, "environment");
  if (module.scene) safeChild(root, module.scene, "scene");
  if (module.paramsSchema) safeChild(root, module.paramsSchema, "params.schema");
  if (module.paramsDefaults) safeChild(root, module.paramsDefaults, "params.defaults");
  for (const resource of module.resources) safeChild(root, resource, "resource");
  for (const script of module.scripts) safeChild(root, script, "script");
  for (const test of module.tests) safeChild(root, test, "test");
  return module;
}

function statSyncExists(path: string): boolean {
  try {
    statSync(path);
    return true;
  } catch {
    return false;
  }
}

function stringList(value: unknown): string[] {
  if (!isArray(value)) return [];
  return value.map((item) => asString(item, "list item"));
}

export function loadScene(path: string): Scene {
  const scenePath = resolve(path);
  let document: unknown;
  try {
    document = JSON.parse(readFileSync(scenePath, "utf8"));
  } catch (error) {
    throw new SchemaValidationError(`Invalid scene JSON: ${scenePath}`, { detail: String(error) });
  }
  if (!isRecord(document)) {
    throw new SchemaValidationError(`Scene must be a JSON object: ${scenePath}`);
  }
  validateDocument(document, "scene", scenePath);

  const nodes = document.nodes as unknown as SceneNode[];
  const edges = document.edges as Record<string, unknown>[];
  const groups = (document.groups ?? []) as Record<string, unknown>[];

  const nodeIds = nodes.map((node) => node.id);
  if (new Set(nodeIds).size !== nodeIds.length) {
    throw new SchemaValidationError(`Duplicate node id in ${scenePath}`, { detail: nodeIds });
  }
  const groupIds = groups.map((group) => String(group.id));
  if (new Set(groupIds).size !== groupIds.length) {
    throw new SchemaValidationError(`Duplicate group id in ${scenePath}`, { detail: groupIds });
  }
  const known = new Set([...nodeIds, ...groupIds]);
  for (const edge of edges) {
    for (const endpoint of ["source", "target"] as const) {
      if (!known.has(String(edge[endpoint]))) {
        throw new SchemaValidationError(
          `Edge ${String(edge.id)} references unknown ${endpoint}: ${String(edge[endpoint])}`,
        );
      }
    }
  }

  const parameters = isRecord(document.parameters)
    ? (document.parameters as Record<string, SceneParameter>)
    : undefined;

  return {
    schemaVersion: document.schema_version as number,
    title:
      typeof document["x-title"] === "string"
        ? document["x-title"]
        : typeof document.title === "string"
          ? document.title
          : undefined,
    lockfile: typeof document.lockfile === "string" ? document.lockfile : undefined,
    parameters,
    nodes,
    edges,
    groups,
    path: scenePath,
  };
}

export function loadRepository(root: string): Repository {
  const repoRoot = resolve(root);
  const manifestPath = join(repoRoot, "grapevne.repo.yaml");
  if (!statSyncExists(manifestPath)) {
    throw new NotFoundError(
      `grapevne.repo.yaml not found in ${repoRoot}; a v2 repository is required`,
    );
  }
  const document = readYaml(manifestPath);
  if (!isRecord(document)) {
    throw new SchemaValidationError(`Repository manifest must be a mapping: ${manifestPath}`);
  }
  validateDocument(document, "repo", manifestPath);

  const manifest: RepoManifest = {
    schemaVersion: document.schema_version as number,
    name: asString(document.name, "name"),
    title: typeof document.title === "string" ? document.title : asString(document.name, "name"),
    description: typeof document.description === "string" ? document.description : "",
    maintainers: isArray(document.maintainers)
      ? (document.maintainers as Record<string, string>[])
      : [],
    modules: (document.modules as Record<string, unknown>[]).map((entry) => ({
      path: asString(entry.path, "module.path"),
      version: asString(entry.version, "module.version"),
    })),
    path: manifestPath,
  };

  const seenPaths = new Set<string>();
  const seenNames = new Set<string>();
  const modules: ModuleMeta[] = [];
  for (const entry of manifest.modules) {
    if (seenPaths.has(entry.path)) {
      throw new SchemaValidationError(`Duplicate module path: ${entry.path}`);
    }
    seenPaths.add(entry.path);

    const moduleDir = safeChild(repoRoot, entry.path, "module path");
    const module = loadModule(moduleDir);
    if (seenNames.has(module.name)) {
      throw new SchemaValidationError(`Duplicate module name: ${module.name}`);
    }
    seenNames.add(module.name);
    if (module.version !== entry.version) {
      throw new SchemaValidationError(
        `${entry.path}: manifest version ${entry.version} does not match module version ${module.version}`,
      );
    }
    modules.push(module);
  }

  return { root: repoRoot, manifest, modules };
}

export function moduleDirectory(module: ModuleMeta): string {
  if (!module.path) {
    throw new SchemaValidationError(`Module has no source path: ${module.name}`);
  }
  return dirname(module.path);
}
