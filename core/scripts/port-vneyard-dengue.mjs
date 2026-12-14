// One-off migration helper for the v1 Dengue workflow.
// The committed v2 content includes subsequent manual fixes: modernised conda
// environments, GISAID-style fixture headers, date-safe R metadata cleaning and
// module-specific review. Re-run and review the generated diff before use.

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

import { parse as parseYaml, stringify as stringifyYaml } from "yaml";

const [vneyardArg, targetArg] = process.argv.slice(2);
if (!vneyardArg || !targetArg) {
  console.error("usage: node scripts/port-vneyard-dengue.mjs <vneyard-root> <grapevne-modules-root>");
  process.exit(2);
}
const vneyard = resolve(vneyardArg);
const target = resolve(targetArg);
const sceneFiles = ["Dengue_DTA.json", "Dengue_HyPhy.json"];

const oldScene = (name) =>
  JSON.parse(readFileSync(join(vneyard, "workflows/Dengue", name), "utf8"));

const nodePath = (node) => {
  const snakefile = node.data?.config?.config?.snakefile;
  return snakefile?.kwargs?.path ?? snakefile?.path ?? "";
};

const snake = (name) =>
  name
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1_$2")
    .replace(/[^A-Za-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toLowerCase();

const title = (name) => name;

const moduleInfo = new Map();
for (const file of sceneFiles) {
  const scene = oldScene(file);
  for (const node of scene.nodes) {
    const path = nodePath(node);
    if (!path) continue;
    const oldDir = dirname(dirname(path));
    const name = oldDir.split("/").pop();
    const org = oldDir.split("/")[1];
    if (!moduleInfo.has(oldDir)) {
      moduleInfo.set(oldDir, {
        oldDir,
        org,
        name,
        snake: snake(name),
        title: title(name),
        type: node.data.config.type,
        ports: new Map(),
      });
    }
    const info = moduleInfo.get(oldDir);
    const boundary = node.data?.config?.config?.config ?? {};
    const ports = Array.isArray(boundary.ports) ? boundary.ports : [];
    for (const port of ports) {
      if (port?.ref) info.ports.set(port.ref, { ref: port.ref, label: port.label ?? port.ref });
    }
    if (ports.length === 0) {
      const inputNamespace = boundary.input_namespace;
      if (inputNamespace && typeof inputNamespace === "object") {
        for (const ref of Object.keys(inputNamespace)) {
          if (!info.ports.has(ref)) info.ports.set(ref, { ref, label: ref });
        }
      } else if (typeof inputNamespace === "string") {
        info.ports.set("in", { ref: "in", label: "In" });
      }
    }
  }
}

const firstDocString = (text) => {
  const match = text.match(/^\s*"""([\s\S]*?)"""/);
  if (!match) return "";
  return (match[1].split("\n").find((line) => line.trim()) ?? "").trim();
};

const schemaFor = (value) => {
  if (Array.isArray(value)) {
    return value.length
      ? { type: "array", items: schemaFor(value.find((item) => item !== null && item !== undefined) ?? "") }
      : { type: "array" };
  }
  if (value === null || value === undefined) return { type: "string" };
  if (typeof value === "number") return { type: "number" };
  if (typeof value === "boolean") return { type: "boolean" };
  if (typeof value === "object") {
    const properties = {};
    for (const [key, item] of Object.entries(value)) properties[key] = schemaFor(item);
    return { type: "object", properties, additionalProperties: true };
  }
  return { type: "string" };
};

const stripUiKeys = (value) => {
  if (Array.isArray(value)) return value.map(stripUiKeys);
  if (value && typeof value === "object") {
    const out = {};
    for (const [key, item] of Object.entries(value)) {
      if (key.startsWith(":")) continue;
      out[key] = stripUiKeys(item);
    }
    return out;
  }
  return value;
};

const splitArgs = (text) => {
  const args = [];
  let start = 0;
  let depth = 0;
  let quote = null;
  let escape = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quote) {
      if (escape) escape = false;
      else if (ch === "\\") escape = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === "(" || ch === "[" || ch === "{") depth += 1;
    else if (ch === ")" || ch === "]" || ch === "}") depth -= 1;
    else if (ch === "," && depth === 0) {
      args.push(text.slice(start, i));
      start = i + 1;
    }
  }
  const tail = text.slice(start);
  if (tail.trim() || args.length) args.push(tail);
  return args.map((arg) => arg.trim());
};

const matchParen = (text, open) => {
  let depth = 0;
  let quote = null;
  let escape = false;
  for (let i = open; i < text.length; i += 1) {
    const ch = text[i];
    if (quote) {
      if (escape) escape = false;
      else if (ch === "\\") escape = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "(") depth += 1;
    else if (ch === ")") {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
};

const quoted = (arg) => {
  const text = arg.trim();
  if ((text.startsWith('"') && text.endsWith('"')) || (text.startsWith("'") && text.endsWith("'"))) {
    return text.slice(1, -1);
  }
  return null;
};

const rewriteCalls = (text, ports) => {
  const names = ["benchmark", "params", "resource", "output", "script", "input", "param", "env", "log"];
  let result = "";
  let index = 0;
  const pattern = new RegExp(`(?<![\\w.])(?:${names.join("|")})\\s*\\(`, "g");
  while (true) {
    pattern.lastIndex = index;
    const match = pattern.exec(text);
    if (!match) {
      result += text.slice(index);
      break;
    }
    const open = text.indexOf("(", match.index);
    const close = matchParen(text, open);
    if (close === -1) {
      result += text.slice(index);
      break;
    }
    const nameMatch = text.slice(match.index, open).trim();
    const name = names.find((candidate) => new RegExp(`(?:^|[^\\w.])${candidate}\\s*$`).test(nameMatch));
    if (!name) {
      result += text.slice(index, open + 1);
      index = open + 1;
      continue;
    }
    let args = splitArgs(text.slice(open + 1, close));
    let replacement;
    if (name === "input") {
      const defaultPort = ports.has("in") ? "in" : ports.values().next().value?.ref ?? "in";
      if (args.length === 0) {
        args = [`"${defaultPort}"`];
      } else if (args.length === 1) {
        if (args[0] === '""' || args[0] === "''") args = [`"${defaultPort}"`];
        else args = [`"${defaultPort}"`, args[0]];
      } else {
        const port = quoted(args[1]);
        if (port && ports.has(port)) args.splice(0, 2, args[1], args[0]);
        else args = [`"${defaultPort}"`, ...args];
      }
      replacement = `gv.input(${args.join(", ")})`;
    } else if (name === "output") {
      if (args.length === 0) replacement = "gv.output()";
      else if (quoted(args[0]) === "out") replacement = `gv.output(${args.join(", ")})`;
      else replacement = `gv.output("out", ${args.join(", ")})`;
    } else if (name === "param") {
      replacement =
        args.length > 1 && quoted(args[0]) === "Triggers"
          ? `gv.params(${args.join(", ")})`
          : `gv.param(${args.join(", ")})`;
    } else if (name === "params") {
      replacement = `gv.params(${args.join(", ")})`;
    } else {
      replacement = `gv.${name}(${args.join(", ")})`;
    }
    result += text.slice(index, match.index) + replacement;
    index = close + 1;
  }
  return result;
};

const rewriteSnakefile = (text, ports) => {
  let out = text
    .replace("from grapevne_helper import import_grapevne", "from grapevne_helper import Grapevne")
    .replace(/grapevne\s*=\s*import_grapevne\(workflow\)[^\n]*\n/, "gv = Grapevne(config)\n")
    .replace(/globals\(\)\.update\(vars\(grapevne\)\)[^\n]*\n/, "");
  out = out.replace(
    /config\s*\[\s*['"]params['"]\s*\]\s*\[\s*['"]([^'"]+)['"]\s*\]/g,
    'gv.param("$1")',
  );
  for (let pass = 0; pass < 5; pass += 1) {
    const next = rewriteCalls(out, ports);
    if (next === out) break;
    out = next;
  }
  return out;
};

const copyFilter = (source) => {
  const name = source.split("/").pop();
  return ![
    ".git",
    ".test.sh",
    ".test.yaml",
    "results",
    "__pycache__",
    "grapevne_helper.py",
  ].includes(name);
};

const ensureDir = (path) => mkdirSync(path, { recursive: true });

const walked = (root) => {
  const files = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (entry.isFile()) files.push(path);
    }
  };
  if (existsSync(root)) walk(root);
  return files;
};

for (const info of moduleInfo.values()) {
  const oldDir = join(vneyard, info.oldDir);
  const destination = join(target, "modules", info.org, info.snake);
  ensureDir(dirname(destination));
  cpSync(oldDir, destination, { recursive: true, filter: copyFilter });
  ensureDir(join(destination, "config"));

  const oldConfigPath = join(oldDir, "config/config.yaml");
  const oldConfig = existsSync(oldConfigPath)
    ? (parseYaml(readFileSync(oldConfigPath, "utf8")) ?? {})
    : {};
  const params =
    oldConfig && typeof oldConfig === "object" && !Array.isArray(oldConfig)
      ? stripUiKeys(oldConfig.params && typeof oldConfig.params === "object" ? oldConfig.params : {})
      : {};
  writeFileSync(join(destination, "config/config.yaml"), stringifyYaml(params, { lineWidth: 0 }));

  const properties = {};
  for (const [key, value] of Object.entries(params)) properties[key] = schemaFor(value);
  if (Object.keys(properties).length) {
    writeFileSync(
      join(destination, "params.schema.json"),
      `${JSON.stringify(
        {
          $schema: "https://json-schema.org/draft/2020-12/schema",
          type: "object",
          properties,
          additionalProperties: false,
        },
        null,
        2,
      )}\n`,
    );
  }

  const snakefilePath = join(destination, "workflow/Snakefile");
  const originalSnakefile = readFileSync(snakefilePath, "utf8");
  const rules = [...originalSnakefile.matchAll(/^rule\s+([A-Za-z0-9_]+)\s*:/gm)].map((match) => match[1]);
  let targetRule = rules.includes("all")
    ? "all"
    : rules.includes("target")
      ? "target"
      : [...rules].reverse().find((rule) => rule !== "_test");
  if (!targetRule) targetRule = "all";
  writeFileSync(snakefilePath, rewriteSnakefile(originalSnakefile, info.ports));

  const moduleYaml = {
    schema_version: 2,
    kind: "module",
    name: info.snake,
    title: info.title,
    version: "1.0.0",
    description: firstDocString(originalSnakefile),
    ports: [...info.ports.values()],
    outputs: [{ ref: "out", namespace: "out", label: "Output" }],
    params: {
      defaults: "config/config.yaml",
      ...(Object.keys(properties).length ? { schema: "params.schema.json" } : {}),
    },
    entrypoint: "workflow/Snakefile",
    target: targetRule,
  };
  writeFileSync(join(destination, "module.yaml"), stringifyYaml(moduleYaml, { lineWidth: 0 }));
  console.log(
    `ported ${info.oldDir} -> modules/${info.org}/${info.snake} target=${targetRule} ports=${[...info.ports.keys()].join(",")}`,
  );
}

const oldToNew = (path) => {
  const oldDir = dirname(dirname(path));
  const info = moduleInfo.get(oldDir);
  if (!info) throw new Error(`Unknown module path: ${path}`);
  return `modules/${info.org}/${info.snake}`;
};

const normalizeConfig = (config, modulePath) => {
  if (!config || typeof config !== "object") return config;
  const schemaPath = join(target, modulePath, "params.schema.json");
  if (!existsSync(schemaPath)) return config;
  const schema = JSON.parse(readFileSync(schemaPath, "utf8"));
  for (const [key, definition] of Object.entries(schema.properties ?? {})) {
    const value = config[key];
    if (value === undefined) continue;
    if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}T00:00:00\.000Z$/.test(value)) {
      config[key] = value.slice(0, 10);
      continue;
    }
    if (definition.type === "number" && typeof value === "string" && value.trim() && !Number.isNaN(Number(value))) {
      config[key] = Number(value);
    } else if (
      definition.type === "boolean" &&
      typeof value === "string" &&
      ["true", "false"].includes(value.toLowerCase())
    ) {
      config[key] = value.toLowerCase() === "true";
    } else if (definition.type === "array" && !Array.isArray(value)) {
      config[key] = [value];
    }
  }
  return config;
};

const convertScene = (input, output, sceneTitle) => {
  const nodes = input.nodes.map((node) => {
    const path = nodePath(node);
    const config = normalizeConfig(node.data?.config?.config?.config?.params, oldToNew(path));
    return {
      id: node.id,
      type: node.data?.config?.type === "source" ? "source" : "module",
      name: node.data?.config?.name ?? node.data?.label ?? node.id,
      source: {
        type: "github",
        repo: "kraemer-lab/grapevne-modules",
        manifest_version: 2,
        path: oldToNew(path),
        ref: { kind: "branch", value: "main" },
      },
      ...(config && typeof config === "object" ? { config: stripUiKeys(config) } : {}),
      ...(node.position ? { position: node.position } : {}),
    };
  });
  const edges = input.edges.map((edge) => ({
    id: edge.id,
    source: edge.source,
    target: edge.target,
    ...(edge.sourceHandle ? { sourceHandle: edge.sourceHandle } : {}),
    ...(edge.targetHandle ? { targetHandle: edge.targetHandle } : {}),
    ...(edge.type ? { type: edge.type } : {}),
  }));
  const scene = { schema_version: 2, "x-title": sceneTitle, nodes, edges, groups: [] };
  writeFileSync(join(target, output), `${JSON.stringify(scene, null, 2)}\n`);
  console.log(`wrote ${output}`);
};

ensureDir(join(target, "scenes"));
convertScene(oldScene("Dengue_DTA.json"), "scenes/dengue-dta.json", "Dengue DTA");
convertScene(oldScene("Dengue_HyPhy.json"), "scenes/dengue-hyphy.json", "Dengue HyPhy");
