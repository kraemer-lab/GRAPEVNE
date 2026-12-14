import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

import { parse as parseYaml, stringify as stringifyYaml } from "yaml";

import { buildScene } from "./build.js";
import { writeWorkflowBundle } from "./bundle.js";
import { GrapevneError, SchemaValidationError, UnsupportedFeature } from "./errors.js";
import {
  dagSnakefile,
  deleteAllOutput,
  listTargets,
  probeSnakemake,
  runSnakemake,
} from "./execute.js";
import { writeLockfile } from "./lock.js";
import { resolveRepositoryIndex } from "./repository-index.js";
import { loadModule, loadRepository, loadScene } from "./model.js";
import { SCHEMA_VERSION, schemaDir } from "./schema.js";

interface CliOptions {
  repo?: string[];
  output?: string;
  json?: boolean;
  snakemake?: string;
  cores?: string;
  "dry-run"?: boolean;
  force?: boolean;
  "use-conda"?: boolean;
  name?: string;
  title?: string;
  version?: string;
  input?: string[];
  "output-port"?: string;
  param?: string[];
}

function snakemakeOptions(options: CliOptions) {
  return options.snakemake ? { executable: options.snakemake } : {};
}

function version(): string {
  try {
    const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as {
      version?: string;
    };
    return pkg.version ?? "0.0.0";
  } catch {
    return "0.0.0";
  }
}

function print(value: unknown, json: boolean): void {
  if (json) {
    console.log(JSON.stringify(value, null, 2));
  } else if (typeof value === "string") {
    console.log(value);
  } else {
    console.log(JSON.stringify(value, null, 2));
  }
}

function detectKind(path: string): "repo" | "module" | "scene" {
  if (statSync(path).isDirectory()) {
    if (existsSync(join(path, "grapevne.repo.yaml"))) return "repo";
    if (existsSync(join(path, "module.yaml"))) return "module";
    throw new UnsupportedFeature(`Not a v2 module or repository: ${path}`);
  }
  if (path.endsWith(".json")) return "scene";
  throw new UnsupportedFeature(`Unsupported path: ${path}`);
}

function validatePath(path: string): Record<string, unknown> {
  const kind = detectKind(path);
  if (kind === "repo") {
    const repo = loadRepository(path);
    return { ok: true, kind, path, name: repo.manifest.name, modules: repo.modules.length };
  }
  if (kind === "module") {
    const module = loadModule(path);
    return { ok: true, kind, path, name: module.name, version: module.version };
  }
  const scene = loadScene(path);
  return { ok: true, kind, path, nodes: scene.nodes.length, edges: scene.edges.length };
}

async function run(argv: string[]): Promise<number> {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      repo: { type: "string", multiple: true },
      output: { type: "string", short: "o" },
      json: { type: "boolean" },
      snakemake: { type: "string" },
      cores: { type: "string" },
      "dry-run": { type: "boolean" },
      force: { type: "boolean" },
      "use-conda": { type: "boolean" },
      name: { type: "string" },
      title: { type: "string" },
      version: { type: "string" },
      input: { type: "string", multiple: true },
      "output-port": { type: "string" },
      param: { type: "string", multiple: true },
    },
  });
  const options = values as CliOptions;
  const [command, subcommand, ...rest] = positionals;

  if (!command || command === "version") {
    const data = {
      gvne: version(),
      schema_version: SCHEMA_VERSION,
      schema_dir: schemaDir(),
    };
    print(options.json ? data : `gvne ${data.gvne} (schema v${data.schema_version})`, !!options.json);
    return 0;
  }

  if (command === "validate") {
    const paths = [subcommand, ...rest].filter((value): value is string => Boolean(value));
    if (!paths.length) throw new UnsupportedFeature("validate requires at least one path");
    const results: Record<string, unknown>[] = [];
    let failed = false;
    for (const path of paths) {
      try {
        results.push(validatePath(path));
      } catch (error) {
        failed = true;
        results.push({
          ok: false,
          path,
          ...(error instanceof GrapevneError
            ? { code: error.code, message: error.message, detail: error.detail }
            : { message: String(error) }),
        });
      }
    }
    print(results, !!options.json);
    return failed ? 2 : 0;
  }

  if (command === "modules" && subcommand === "list") {
    const repoPath = rest[0];
    if (!repoPath) throw new UnsupportedFeature("modules list requires a repository path");
    const repo = loadRepository(repoPath);
    const modules = repo.modules.map((module) => ({
      name: module.name,
      title: module.title,
      version: module.version,
      path: module.path,
    }));
    print(options.json ? { repo: repo.manifest.name, modules } : modules, !!options.json);
    return 0;
  }

  if (command === "modules" && subcommand === "get") {
    const [repoPath, name] = rest;
    if (!repoPath || !name) {
      throw new UnsupportedFeature("modules get requires <repo> <name>");
    }
    const repo = loadRepository(repoPath);
    const module = repo.modules.find((candidate) => candidate.name === name);
    if (!module) throw new SchemaValidationError(`Module not found: ${name}`);
    print(module, !!options.json);
    return 0;
  }

  if (command === "module" && subcommand === "init") {
    const target = rest[0];
    if (!target) {
      throw new UnsupportedFeature(
        "module init requires <path> [--name <name>] [--input <port>...]",
      );
    }
    if (existsSync(join(target, "module.yaml")) && !options.force) {
      throw new UnsupportedFeature(`Module already exists: ${target} (use --force to overwrite)`);
    }
    const name = options.name ?? basename(target);
    const title = options.title ?? name;
    const version = options.version ?? "1.0.0";
    const inputs = options.input ?? [];
    const output = options["output-port"] ?? "out";
    const params: Record<string, unknown> = {};
    for (const entry of options.param ?? []) {
      const separator = entry.indexOf("=");
      if (separator < 1) throw new UnsupportedFeature(`Invalid --param: ${entry}`);
      const key = entry.slice(0, separator);
      const raw = entry.slice(separator + 1);
      let value: unknown = raw;
      try {
        value = parseYaml(raw);
      } catch {
        value = raw;
      }
      params[key] = value;
    }

    const moduleYaml: Record<string, unknown> = {
      schema_version: 2,
      kind: "module",
      name,
      title,
      version,
      description: "",
      ports: inputs.map((ref) => ({ ref, label: ref })),
      outputs: [{ ref: output, namespace: output, label: "Output" }],
      params: {
        defaults: "config/config.yaml",
        ...(Object.keys(params).length ? { schema: "params.schema.json" } : {}),
      },
      entrypoint: "workflow/Snakefile",
    };
    mkdirSync(join(target, "config"), { recursive: true });
    mkdirSync(join(target, "workflow"), { recursive: true });
    writeFileSync(join(target, "module.yaml"), stringifyYaml(moduleYaml, { lineWidth: 0 }));
    writeFileSync(
      join(target, "config", "config.yaml"),
      stringifyYaml(params, { lineWidth: 0 }),
    );
    if (Object.keys(params).length) {
      const properties: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(params)) {
        const type = Array.isArray(value)
          ? "array"
          : value === null
            ? "string"
            : typeof value === "number"
              ? "number"
              : typeof value === "boolean"
                ? "boolean"
                : typeof value === "object"
                  ? "object"
                  : "string";
        properties[key] = { type };
      }
      writeFileSync(
        join(target, "params.schema.json"),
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

    const rule = name
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .replace(/^([0-9])/, "m_$1");
    const snakefile = [
      'configfile: "config/config.yaml"',
      "",
      "from grapevne_helper import Grapevne",
      "",
      "gv = Grapevne(config)",
      "",
      "rule all:",
      "    input:",
      `        gv.output("${output}", "result.txt")`,
      "",
      `rule ${rule}:`,
    ];
    if (inputs.length) {
      snakefile.push("    input:");
      for (const port of inputs) snakefile.push(`        gv.input("${port}", "input.txt"),`);
    }
    snakefile.push("    output:", `        gv.output("${output}", "result.txt")`);
    if (Object.keys(params).length) {
      snakefile.push("    params:");
      for (const key of Object.keys(params)) {
        snakefile.push(`        ${key}=gv.param("${key}"),`);
      }
    }
    snakefile.push(
      '    shell:',
      '        "echo TODO: replace this command with the module implementation && touch {output}"',
      "",
    );
    writeFileSync(join(target, "workflow", "Snakefile"), `${snakefile.join("\n")}\n`);

    const result = {
      path: target,
      name,
      files: [
        "module.yaml",
        "config/config.yaml",
        "workflow/Snakefile",
        ...(Object.keys(params).length ? ["params.schema.json"] : []),
      ],
    };
    print(result, !!options.json);
    return 0;
  }

  if (command === "build") {
    const scenePath = subcommand;
    if (!scenePath) {
      throw new UnsupportedFeature("build requires <scene> [--repo <path>...]");
    }
    const scene = loadScene(scenePath);
    const repositories = await resolveRepositoryIndex(scene, {
      localRoots: options.repo ?? [],
    });
    const result = buildScene(scene, repositories, options.output ?? "build");
    writeWorkflowBundle(result.output, scene);
    print(result, !!options.json);
    return 0;
  }

  if (command === "lock") {
    const scenePath = subcommand;
    if (!scenePath) {
      throw new UnsupportedFeature("lock requires <scene> [--repo <path>...]");
    }
    const scene = loadScene(scenePath);
    const repositories = await resolveRepositoryIndex(scene, {
      localRoots: options.repo ?? [],
    });
    const result = writeLockfile(scene, repositories, options.output ?? "grapevne.lock.json");
    print(result, !!options.json);
    return 0;
  }

  if (command === "probe") {
    const info = await probeSnakemake(snakemakeOptions(options));
    print(info, !!options.json);
    return 0;
  }

  if (command === "lint" || command === "dag" || command === "targets" || command === "delete") {
    const snakefile = subcommand;
    if (!snakefile) throw new UnsupportedFeature(`${command} requires a Snakefile path`);
    const executeOptions = snakemakeOptions(options);
    if (command === "lint") {
      const result = await runSnakemake(
        ["--snakefile", snakefile, "--lint", "json"],
        executeOptions,
      );
      print(result, !!options.json);
      return result.code ?? 3;
    }
    if (command === "dag") {
      const data = await dagSnakefile(snakefile, executeOptions);
      print(data, true);
      return 0;
    }
    if (command === "targets") {
      const data = await listTargets(snakefile, executeOptions);
      print(data, !!options.json);
      return 0;
    }
    const result = await deleteAllOutput(snakefile, executeOptions);
    print(result, !!options.json);
    return result.code ?? 3;
  }

  if (command === "run") {
    const snakefile = subcommand;
    if (!snakefile) throw new UnsupportedFeature("run requires a Snakefile path");
    const args = ["--snakefile", snakefile, "--cores", options.cores ?? "1"];
    if (options["dry-run"]) args.push("--dry-run");
    if (options.force) args.push("--force");
    if (options["use-conda"]) args.push("--use-conda");
    args.push(...rest);
    const result = await runSnakemake(args, {
      ...snakemakeOptions(options),
      onStdout: (line) => console.log(line),
      onStderr: (line) => console.error(line),
    });
    return result.code ?? 3;
  }

  throw new UnsupportedFeature(`Unknown command: ${[command, subcommand].filter(Boolean).join(" ")}`);
}

export async function main(argv: string[]): Promise<number> {
  try {
    return await run(argv);
  } catch (error) {
    const json = argv.includes("--json");
    if (error instanceof GrapevneError) {
      print({ ok: false, code: error.code, message: error.message, detail: error.detail }, json);
      return error.exitCode;
    }
    print({ ok: false, message: String(error) }, json);
    return 3;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  });
}
