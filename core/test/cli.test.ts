import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

import { main } from "../src/cli.js";

const FIXTURES = fileURLToPath(new URL("../../examples/v2-repo/", import.meta.url));
const REPO = FIXTURES;
const SCENE = join(FIXTURES, "scenes/flat.json");
const PACKAGE = JSON.parse(
  readFileSync(new URL("../package.json", import.meta.url), "utf8"),
) as { version: string };

async function capture(fn: () => Promise<number>): Promise<{ code: number; output: string }> {
  const original = console.log;
  const lines: string[] = [];
  console.log = (...args: unknown[]) => lines.push(args.map(String).join(" "));
  try {
    return { code: await fn(), output: lines.join("\n") };
  } finally {
    console.log = original;
  }
}

test("version --json", async () => {
  const { code, output } = await capture(() => main(["version", "--json"]));
  assert.equal(code, 0);
  const data = JSON.parse(output) as Record<string, unknown>;
  assert.equal(data.schema_version, 2);
  assert.equal(data.gvne, PACKAGE.version);
});

test("validate a repository and scene", async () => {
  const { code, output } = await capture(() => main(["validate", REPO, SCENE, "--json"]));
  assert.equal(code, 0);
  const data = JSON.parse(output) as Record<string, unknown>[];
  assert.deepEqual(
    data.map((item) => item.kind),
    ["repo", "scene"],
  );
  assert.ok(data.every((item) => item.ok === true));
});

test("modules list --json", async () => {
  const { code, output } = await capture(() => main(["modules", "list", REPO, "--json"]));
  assert.equal(code, 0);
  const data = JSON.parse(output) as { modules: { name: string }[] };
  assert.deepEqual(
    data.modules.map((module) => module.name),
    ["copy_run", "touch", "pipeline"],
  );
});

test("build and lock from the CLI", async () => {
  const output = mkdtempSync(join(tmpdir(), "gvne-cli-"));
  try {
    const build = await capture(() =>
      main(["build", SCENE, "--repo", REPO, "-o", join(output, "build"), "--json"]),
    );
    assert.equal(build.code, 0);
    const built = JSON.parse(build.output) as { modules: string[] };
    assert.deepEqual(built.modules, ["touch", "copy_run"]);

    const lock = await capture(() =>
      main(["lock", SCENE, "--repo", REPO, "-o", join(output, "grapevne.lock.json"), "--json"]),
    );
    assert.equal(lock.code, 0);
    const locked = JSON.parse(lock.output) as { modules: number };
    assert.equal(locked.modules, 2);
  } finally {
    rmSync(output, { recursive: true, force: true });
  }
});

test("module init creates a v2 module scaffold", async () => {
  const root = mkdtempSync(join(tmpdir(), "gvne-module-init-"));
  try {
    const target = join(root, "copy_run");
    const result = await capture(() =>
      main([
        "module",
        "init",
        target,
        "--name",
        "copy_run",
        "--input",
        "in",
        "--output-port",
        "out",
        "--param",
        "threshold=0.5",
        "--json",
      ]),
    );
    assert.equal(result.code, 0);
    assert.equal(existsSync(join(target, "module.yaml")), true);
    assert.equal(existsSync(join(target, "params.schema.json")), true);
    const snakefile = readFileSync(join(target, "workflow", "Snakefile"), "utf8");
    assert.match(snakefile, /from grapevne_helper import Grapevne/);
    assert.match(snakefile, /gv\.input\("in", "input.txt"\)/);
    assert.match(snakefile, /threshold=gv\.param\("threshold"\)/);
    const schema = JSON.parse(
      readFileSync(join(target, "params.schema.json"), "utf8"),
    ) as { properties: { threshold: { type: string } } };
    assert.equal(schema.properties.threshold.type, "number");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
