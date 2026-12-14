import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

import {
  buildScene,
  loadRepository,
  loadScene,
  resolveRepositoryIndex,
  SchemaValidationError,
  writeLockfile,
} from "../src/index.js";

const FIXTURES = fileURLToPath(new URL("../../examples/v2-repo/", import.meta.url));
const SCENE = join(FIXTURES, "scenes/flat.json");

const renamedCopy = (root: string, name: string): string => {
  const target = join(root, name);
  cpSync(FIXTURES, target, { recursive: true });
  writeFileSync(
    join(target, "grapevne.repo.yaml"),
    readFileSync(join(target, "grapevne.repo.yaml"), "utf8").replace(
      "name: test-repo",
      `name: ${name}`,
    ),
    "utf8",
  );
  return target;
};

test("resolves multiple local repositories from a scene", async () => {
  const root = mkdtempSync(join(tmpdir(), "gvne-resolver-"));
  try {
    const repoA = renamedCopy(root, "repo-a");
    const repoB = renamedCopy(root, "repo-b");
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
    const index = await resolveRepositoryIndex(scene, { localRoots: [repoA, repoB] });
    assert.equal(index.moduleForNode(scene.nodes[0]).module.name, "touch");
    assert.equal(index.moduleForNode(scene.nodes[1]).module.name, "copy_run");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("resolves remote repositories and nested composite sources", async () => {
  const scene = loadScene(join(FIXTURES, "scenes/composite.json"));
  const remoteSource = (path: string) => ({
    type: "github" as const,
    repo: "example/modules",
    manifest_version: 2,
    path,
    ref: { kind: "branch" as const, value: "main" },
  });
  scene.nodes[0].source = remoteSource("modules/Tutorial/pipeline");
  scene.nodes[1].source = remoteSource("modules/Tutorial/touch");
  const repository = loadRepository(FIXTURES);
  let fetches = 0;
  const index = await resolveRepositoryIndex(scene, {
    fetch: async () => {
      fetches += 1;
      return repository;
    },
  });
  assert.equal(fetches, 1);
  assert.equal(index.moduleForNode(scene.nodes[0]).module.name, "pipeline");
});

test("normalizes local sources inside a remote composite scene", async () => {
  const scene = loadScene(join(FIXTURES, "scenes/composite.json"));
  for (const node of scene.nodes) {
    node.source = {
      type: "github",
      repo: "example/modules",
      manifest_version: 2,
      path: node.source.path,
      ref: { kind: "branch", value: "main" },
    };
  }
  const repository = loadRepository(FIXTURES);
  const index = await resolveRepositoryIndex(scene, {
    fetch: async () => repository,
  });
  const root = mkdtempSync(join(tmpdir(), "gvne-remote-composite-"));
  try {
    const result = buildScene(scene, index, join(root, "build"));
    assert.deepEqual(result.modules, ["touch", "copy_run"]);
    const lock = writeLockfile(scene, index, join(root, "grapevne.lock.json"));
    assert.equal(lock.modules, 2);
    const data = JSON.parse(readFileSync(lock.path, "utf8")) as {
      modules: { repo: string }[];
    };
    assert.ok(data.modules.every((module) => module.repo === "example/modules"));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("rejects local repositories when publishing", async () => {
  await assert.rejects(
    () =>
      resolveRepositoryIndex(loadScene(SCENE), {
        localRoots: [FIXTURES],
        requireRemote: true,
      }),
    (error: unknown) =>
      error instanceof SchemaValidationError && /Published workflows require online modules/.test(error.message),
  );
});
