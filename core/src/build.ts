import { copyFileSync, cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { basename, dirname, join, posix, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { stringify as stringifyYaml } from "yaml";

import { SchemaValidationError } from "./errors.js";
import { expandScene } from "./expand.js";
import type { ModuleMeta, Scene } from "./model.js";
import type { RepositoryIndex } from "./repository-index.js";
import { moduleDirectory } from "./model.js";
import { moduleForNode, readValues } from "./module-utils.js";
import { resolveWorkflowParameters } from "./workflow-parameters.js";

function helperPath(name: string): string {
  const packaged = fileURLToPath(new URL(`../runtime/${name}`, import.meta.url));
  if (existsSync(packaged)) return packaged;
  return fileURLToPath(new URL(`../../runtime/${name}`, import.meta.url));
}

const HELPER_NAME = "grapevne_helper.py";

const IGNORED_NAMES = new Set([
  ".snakemake",
  "results",
  "logs",
  "benchmarks",
  "__pycache__",
  ".pytest_cache",
]);

export interface BuildResult {
  output: string;
  snakefile: string;
  config: string;
  modules: string[];
}

function slug(name: string): string {
  const value = name
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "");
  if (!value) throw new SchemaValidationError(`Invalid module name for rule: ${name}`);
  return /^[0-9]/.test(value) ? `m_${value}` : value;
}

function ruleNames(scene: Scene, repositories: RepositoryIndex): Map<string, string> {
  const rules = new Map<string, string>();
  const used = new Set<string>();
  for (const node of scene.nodes) {
    const module = moduleForNode(node, repositories);
    const base = slug(module.name);
    let candidate = base;
    let suffix = 2;
    while (used.has(candidate)) {
      candidate = `${base}_${suffix}`;
      suffix += 1;
    }
    used.add(candidate);
    rules.set(node.id, candidate);
  }
  return rules;
}

function inputEdges(scene: Scene): Map<string, Map<string, string>> {
  const byTarget = new Map<string, Map<string, string>>();
  for (const edge of scene.edges) {
    const target = String(edge.target);
    const handle = String(edge.targetHandle ?? "");
    const source = String(edge.source);
    let ports = byTarget.get(target);
    if (!ports) {
      ports = new Map();
      byTarget.set(target, ports);
    }
    if (ports.has(handle)) {
      throw new SchemaValidationError(`Multiple edges target ${target}:${handle}`);
    }
    ports.set(handle, source);
  }
  return byTarget;
}

function copyModule(module: ModuleMeta, destination: string): void {
  const source = moduleDirectory(module);
  cpSync(source, destination, {
    recursive: true,
    filter: (file) => {
      const name = basename(file);
      return !IGNORED_NAMES.has(name) && !name.endsWith(".pyc");
    },
  });
}

export function buildScene(
  scene: Scene,
  repositories: RepositoryIndex,
  output: string,
): BuildResult {
  scene = resolveWorkflowParameters(scene, repositories);
  scene = expandScene(scene, repositories);
  const outputDir = resolve(output);
  const rules = ruleNames(scene, repositories);
  const edges = inputEdges(scene);
  const config: Record<string, unknown> = {};
  const copied: string[] = [];

  for (const node of scene.nodes) {
    const module = moduleForNode(node, repositories);
    const rule = rules.get(node.id);
    if (!rule) throw new SchemaValidationError(`No rule name for node: ${node.id}`);

    const destination = join(outputDir, "workflow", "modules", rule);
    mkdirSync(dirname(destination), { recursive: true });
    copyModule(module, destination);
    copied.push(rule);

    const values = readValues(module, node, scene);
    const ports = module.ports.map((port) => {
      const sourceId = edges.get(node.id)?.get(port.ref);
      if (!sourceId) {
        if (!port.optional) {
          throw new SchemaValidationError(
            `Node ${node.id}: required port '${port.ref}' is not connected`,
          );
        }
        return {
          ref: port.ref,
          label: port.label,
          namespace: "",
          optional: true,
          multiple: port.multiple,
        };
      }
      return {
        ref: port.ref,
        label: port.label,
        namespace: rules.get(sourceId) ?? "",
        optional: port.optional,
        multiple: port.multiple,
      };
    });

    if (module.outputs.length !== 1) {
      throw new SchemaValidationError(
        `${module.name}: the build skeleton supports exactly one output`,
      );
    }

    const output = module.outputs[0];
    config[rule] = {
      name: node.name,
      type: node.type,
      snakefile: posix.join("modules", rule, module.entrypoint),
      config: {
        ...values,
        gvne: {
          name: node.name,
          inputs: Object.fromEntries(ports.map((port) => [port.ref, port.namespace])),
          outputs: { [output.ref]: rule },
          namespace: rule,
          directory: posix.join("workflow", "modules", rule),
        },
      },
    };
  }

  const workflowDir = join(outputDir, "workflow");
  const configDir = join(outputDir, "config");
  mkdirSync(workflowDir, { recursive: true });
  mkdirSync(configDir, { recursive: true });
  copyFileSync(helperPath(HELPER_NAME), join(workflowDir, HELPER_NAME));

  const lines = ['configfile: "config/config.yaml"', ""];
  for (const node of scene.nodes) {
    const rule = rules.get(node.id);
    if (!rule) continue;
    lines.push(
      `module ${rule}:`,
      "    snakefile:",
      `        config["${rule}"]["snakefile"]`,
      "    config:",
      `        config["${rule}"]["config"]`,
      `use rule * from ${rule} exclude _test as ${rule}_*`,
      "",
    );
  }

  const edge_sources = new Set(scene.edges.map((edge) => String(edge.source)));
  const leaf_nodes = scene.nodes.filter((node) => !edge_sources.has(node.id));
  const targets = leaf_nodes.length
    ? leaf_nodes.map((node) => {
        const rule = rules.get(node.id);
        if (!rule) throw new SchemaValidationError(`No rule name for node: ${node.id}`);
        const module = moduleForNode(node, repositories);
        const target = module.target ?? "all";
        return `rules.${rule}_${target}.${target === "all" ? "input" : "output"}`;
      })
    : [...rules.values()].map((rule) => `rules.${rule}_all.input`);
  lines.push("rule all:", "    default_target: True", "    input:");
  for (const target of targets) {
    lines.push(`        ${target},`);
  }
  lines.push("");

  const snakefile = join(workflowDir, "Snakefile");
  const configFile = join(configDir, "config.yaml");
  writeFileSync(snakefile, `${lines.join("\n").trimEnd()}\n`, "utf8");
  writeFileSync(configFile, stringifyYaml(config), "utf8");

  return {
    output: outputDir,
    snakefile,
    config: configFile,
    modules: copied,
  };
}
