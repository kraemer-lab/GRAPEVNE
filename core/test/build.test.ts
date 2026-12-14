import assert from "node:assert/strict";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

import { parse as parseYaml } from "yaml";

import {
  buildScene,
  loadRepository,
  loadScene,
  RepositoryIndex,
  resolveWorkflowParameters,
  SchemaValidationError,
  writeWorkflowBundle,
} from "../src/index.js";

const FIXTURES = fileURLToPath(new URL("../../examples/v2-repo/", import.meta.url));
const REPO = FIXTURES;
const SCENE = join(FIXTURES, "scenes/flat.json");

test("builds a flat v2 scene", () => {
  const output = mkdtempSync(join(tmpdir(), "gvne-build-"));
  try {
    const result = buildScene(loadScene(SCENE), new RepositoryIndex([loadRepository(REPO)]), output);
    assert.deepEqual(result.modules, ["touch", "copy_run"]);

    const snakefile = readFileSync(result.snakefile, "utf8");
    assert.match(snakefile, /module touch:/);
    assert.match(snakefile, /module copy_run:/);
    assert.match(snakefile, /use rule \* from copy_run/);
    assert.match(snakefile, /default_target: True/);
    assert.match(snakefile, /rules\.copy_run_all\.input/);
    assert.equal(
      snakefile,
      readFileSync(join(FIXTURES, "golden/flat/workflow/Snakefile"), "utf8"),
    );

    const configText = readFileSync(result.config, "utf8");
    assert.equal(
      configText,
      readFileSync(join(FIXTURES, "golden/flat/config/config.yaml"), "utf8"),
    );
    const config = parseYaml(configText) as Record<string, unknown>;
    const copyRun = config.copy_run as Record<string, unknown>;
    assert.equal(copyRun.name, "Copy run");
    assert.equal(copyRun.type, "module");
    const inner = copyRun.config as Record<string, unknown>;
    const boundary = inner.gvne as Record<string, unknown>;
    assert.equal(boundary.namespace, "copy_run");
    assert.deepEqual(boundary.inputs, { in: "touch" });
    assert.deepEqual(boundary.outputs, { out: "copy_run" });
    assert.equal(inner.input, "results/in/data.csv");

    assert.ok(
      readFileSync(join(output, "workflow/modules/copy_run/workflow/Snakefile"), "utf8").includes(
        "rule all",
      ),
    );
    assert.ok(
      readFileSync(join(output, "workflow/grapevne_helper.py"), "utf8").includes(
        "class Grapevne",
      ),
    );
  } finally {
    rmSync(output, { recursive: true, force: true });
  }
});

test("expands a composite module", () => {
  const output = mkdtempSync(join(tmpdir(), "gvne-build-"));
  try {
    const result = buildScene(
      loadScene(join(FIXTURES, "scenes/composite.json")),
      new RepositoryIndex([loadRepository(REPO)]),
      output,
    );
    assert.deepEqual(result.modules, ["touch", "copy_run"]);
    const config = parseYaml(readFileSync(result.config, "utf8")) as Record<string, unknown>;
    assert.equal(config.pipeline, undefined);
    const copyRun = config.copy_run as Record<string, unknown>;
    const inner = copyRun.config as Record<string, unknown>;
    const boundary = inner.gvne as Record<string, unknown>;
    assert.equal(boundary.namespace, "copy_run");
    assert.deepEqual(boundary.inputs, { in: "touch" });
    assert.deepEqual(boundary.outputs, { out: "copy_run" });
    const snakefile = readFileSync(result.snakefile, "utf8");
    assert.match(snakefile, /rules\.copy_run_all\.input/);
    assert.doesNotMatch(snakefile, /pipeline_all/);
  } finally {
    rmSync(output, { recursive: true, force: true });
  }
});

test("resolves workflow parameter bindings", () => {
  const output = mkdtempSync(join(tmpdir(), "gvne-build-"));
  try {
    const scene = loadScene(SCENE);
    scene.parameters = {
      input_path: { type: "string", default: "results/workflow/input.csv" },
    };
    scene.nodes[1].config = {
      input: "ignored",
      ":input": { param: "input_path" },
    };
    const result = buildScene(scene, new RepositoryIndex([loadRepository(REPO)]), output);
    const config = parseYaml(readFileSync(result.config, "utf8")) as Record<string, unknown>;
    const inner = (config.copy_run as Record<string, unknown>).config as Record<string, unknown>;
    assert.equal(inner.input, "results/workflow/input.csv");
    assert.equal(inner[":input"], undefined);
  } finally {
    rmSync(output, { recursive: true, force: true });
  }
});

test("resolves inherited workflow parameters in composite scenes", () => {
  const scene = loadScene(join(FIXTURES, "modules/Tutorial/pipeline/scene.json"));
  const repo = loadRepository(REPO);
  scene.nodes[0].config = {
    input: "ignored",
    ":input": { param: "root_input" },
  };
  const resolved = resolveWorkflowParameters(scene, new RepositoryIndex([repo]), {
    root_input: { type: "string", default: "results/root/input.csv" },
  });
  const values = resolved.nodes[0].config as Record<string, unknown>;
  assert.equal(values.input, "results/root/input.csv");
});

test("builds a workflow from multiple repositories", () => {
  const root = mkdtempSync(join(tmpdir(), "gvne-multirepo-"));
  try {
    const repoA = join(root, "repo-a");
    const repoB = join(root, "repo-b");
    cpSync(REPO, repoA, { recursive: true });
    cpSync(REPO, repoB, { recursive: true });
    writeFileSync(
      join(repoA, "grapevne.repo.yaml"),
      readFileSync(join(repoA, "grapevne.repo.yaml"), "utf8").replace(
        "name: test-repo",
        "name: repo-a",
      ),
      "utf8",
    );
    writeFileSync(
      join(repoB, "grapevne.repo.yaml"),
      readFileSync(join(repoB, "grapevne.repo.yaml"), "utf8").replace(
        "name: test-repo",
        "name: repo-b",
      ),
      "utf8",
    );
    const scene = loadScene(SCENE);
    scene.nodes[0].source = {
      type: "local",
      repo: "repo-a",
      manifest_version: 2,
      path: "modules/Tutorial/touch",
      ref: { kind: "branch", value: "main" },
    };
    scene.nodes[1].source = {
      type: "local",
      repo: "repo-b",
      manifest_version: 2,
      path: "modules/Tutorial/copy_run",
      ref: { kind: "branch", value: "main" },
    };
    const output = join(root, "build");
    const repositories = new RepositoryIndex([
      loadRepository(repoA),
      loadRepository(repoB),
    ]);
    const result = buildScene(scene, repositories, output);
    assert.deepEqual(result.modules, ["touch", "copy_run"]);
    const config = parseYaml(readFileSync(result.config, "utf8")) as Record<string, unknown>;
    assert.ok(config.copy_run);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("rejects an unconnected required port", () => {
  const output = mkdtempSync(join(tmpdir(), "gvne-build-"));
  const scenePath = join(output, "scene.json");
  try {
    const scene = JSON.parse(readFileSync(SCENE, "utf8")) as Record<string, unknown>;
    scene.edges = [];
    writeFileSync(scenePath, JSON.stringify(scene), "utf8");
    assert.throws(
      () => buildScene(loadScene(scenePath), new RepositoryIndex([loadRepository(REPO)]), join(output, "build")),
      SchemaValidationError,
    );
  } finally {
    rmSync(output, { recursive: true, force: true });
  }
});

test("writes a runnable export bundle", () => {
  const output = mkdtempSync(join(tmpdir(), "gvne-bundle-"));
  try {
    writeWorkflowBundle(output, loadScene(SCENE));
    for (const file of [
      "README.md",
      "run.sh",
      "run.ps1",
      "run.cmd",
      "environment.yaml",
      "grapevne.json",
    ]) {
      assert.equal(existsSync(join(output, file)), true, file);
    }
    assert.match(readFileSync(join(output, "run.sh"), "utf8"), /snakemake --snakefile/);
    assert.match(readFileSync(join(output, "environment.yaml"), "utf8"), /snakemake=9\.27\.2/);
  } finally {
    rmSync(output, { recursive: true, force: true });
  }
});

test("uses a module target rule other than all", () => {
  const root = mkdtempSync(join(tmpdir(), "gvne-target-"));
  try {
    cpSync(REPO, root, { recursive: true });
    const moduleFile = join(root, "modules/Tutorial/copy_run/module.yaml");
    const moduleYaml = readFileSync(moduleFile, "utf8").replace(
      "entrypoint: workflow/Snakefile",
      "target: copy_run\nentrypoint: workflow/Snakefile",
    );
    writeFileSync(moduleFile, moduleYaml, "utf8");
    const result = buildScene(
      loadScene(SCENE),
      new RepositoryIndex([loadRepository(root)]),
      join(root, "build"),
    );
    const snakefile = readFileSync(result.snakefile, "utf8");
    assert.match(snakefile, /rules\.copy_run_copy_run\.output/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
