import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

import {
  loadRepository,
  loadScene,
  RepositoryIndex,
  validateDocument,
  writeLockfile,
} from "../src/index.js";

const FIXTURES = fileURLToPath(new URL("../../examples/v2-repo/", import.meta.url));
const PACKAGE = JSON.parse(
  readFileSync(new URL("../package.json", import.meta.url), "utf8"),
) as { version: string };

test("writes a valid local lockfile", () => {
  const output = mkdtempSync(join(tmpdir(), "gvne-lock-"));
  try {
    const path = join(output, "grapevne.lock.json");
    const result = writeLockfile(
      loadScene(join(FIXTURES, "scenes/flat.json")),
      new RepositoryIndex([loadRepository(FIXTURES)]),
      path,
    );
    assert.equal(result.modules, 2);
    const data = JSON.parse(readFileSync(path, "utf8")) as Record<string, unknown>;
    validateDocument(data, "lock", path);
    assert.equal(data.tool_version, PACKAGE.version);
    const modules = data.modules as Record<string, unknown>[];
    assert.equal(modules.length, 2);
    for (const module of modules) {
      assert.equal(module.commit, "local");
      assert.equal(String(module.content_sha256).length, 64);
      assert.equal(String(module.config_sha256).length, 64);
    }
  } finally {
    rmSync(output, { recursive: true, force: true });
  }
});
