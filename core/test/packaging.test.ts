import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";

import { buildScene, loadRepository, RepositoryIndex } from "../dist/index.js";

test("built package finds schemas and copies the runtime helper", () => {
  const repo = loadRepository(resolve("..", "examples", "v2-repo"));
  const scene = JSON.parse(
    readFileSync(resolve("..", "examples", "v2-repo", "scenes", "flat.json"), "utf8"),
  );
  const output = mkdtempSync(join(tmpdir(), "gvne-packaging-"));
  try {
    buildScene(scene, new RepositoryIndex([repo]), output);
    const helper = join(output, "workflow", "grapevne_helper.py");
    assert.equal(existsSync(helper), true);
    const config = readFileSync(join(output, "config", "config.yaml"), "utf8");
    assert.match(config, /gvne:/);
  } finally {
    rmSync(output, { recursive: true, force: true });
  }
});
