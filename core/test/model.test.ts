import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

import {
  SchemaValidationError,
  loadModule,
  loadRepository,
  loadScene,
} from "../src/index.js";

const FIXTURES = fileURLToPath(new URL("../../examples/v2-repo/", import.meta.url));
const REPO = FIXTURES;

test("loads a v2 module", () => {
  const module = loadModule(join(REPO, "modules/Tutorial/copy_run"));
  assert.equal(module.name, "copy_run");
  assert.equal(module.version, "1.0.0");
  assert.deepEqual(
    module.ports.map((port) => port.ref),
    ["in"],
  );
  assert.deepEqual(
    module.outputs.map((output) => output.namespace),
    ["out"],
  );
});

test("loads a v2 repository", () => {
  const repo = loadRepository(REPO);
  assert.equal(repo.manifest.name, "test-repo");
  assert.deepEqual(
    repo.modules.map((module) => module.name),
    ["copy_run", "touch", "pipeline"],
  );
});

test("loads a v2 scene", () => {
  const scene = loadScene(join(FIXTURES, "scenes/flat.json"));
  assert.equal(scene.nodes.length, 2);
  assert.equal(scene.edges.length, 1);
  assert.equal(scene.nodes[0]?.type, "source");
});

test("rejects a module path traversal", () => {
  const root = mkdtempSync(join(tmpdir(), "gvne-module-"));
  mkdirSync(join(root, "workflow"), { recursive: true });
  writeFileSync(join(root, "workflow/Snakefile"), "");
  writeFileSync(
    join(root, "module.yaml"),
    `schema_version: 2
kind: module
name: escape
title: Escape
version: 1.0.0
ports: []
outputs:
  - ref: out
    namespace: out
entrypoint: ../outside/Snakefile
`,
  );
  assert.throws(() => loadModule(root), SchemaValidationError);
});

test("rejects duplicate ports", () => {
  const root = mkdtempSync(join(tmpdir(), "gvne-module-"));
  mkdirSync(join(root, "workflow"), { recursive: true });
  writeFileSync(join(root, "workflow/Snakefile"), "");
  writeFileSync(
    join(root, "module.yaml"),
    `schema_version: 2
kind: module
name: duplicate
title: Duplicate
version: 1.0.0
ports:
  - ref: in
    label: A
  - ref: in
    label: B
outputs:
  - ref: out
    namespace: out
entrypoint: workflow/Snakefile
`,
  );
  assert.throws(() => loadModule(root), SchemaValidationError);
});

test("rejects a scene node without a source", () => {
  const root = mkdtempSync(join(tmpdir(), "gvne-scene-"));
  const scene = join(root, "scene.json");
  writeFileSync(
    scene,
    JSON.stringify({
      schema_version: 2,
      nodes: [{ id: "n0", type: "module", name: "x" }],
      edges: [],
    }),
  );
  assert.throws(() => loadScene(scene), SchemaValidationError);
});

test("rejects a v1 scene", () => {
  const root = mkdtempSync(join(tmpdir(), "gvne-scene-v1-"));
  const scene = join(root, "scene.json");
  writeFileSync(
    scene,
    JSON.stringify({
      nodes: [{ name: "legacy" }],
      edges: [],
    }),
  );
  assert.throws(() => loadScene(scene), SchemaValidationError);
});
