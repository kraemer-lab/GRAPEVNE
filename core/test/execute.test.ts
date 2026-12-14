import assert from "node:assert/strict";
import { chmodSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { dagSnakefile, listTargets, probeSnakemake, runSnakemake } from "../src/index.js";

function fakeSnakemake(): { dir: string; executable: string } {
  const dir = mkdtempSync(join(tmpdir(), "gvne-fake-snake-"));
  const executable = join(dir, "snakemake");
  writeFileSync(
    executable,
    `#!/usr/bin/env node
const args = process.argv.slice(2);
if (args.includes("--version")) {
  console.log("9.1.0");
} else if (args.includes("--list")) {
  console.log("rule_a\\nrule_b");
} else if (args.includes("--d3dag")) {
  console.log("True");
  console.log(JSON.stringify({ nodes: [], links: [] }));
  console.log("False");
} else {
  console.log(JSON.stringify({ args, cwd: process.cwd() }));
}
`,
  );
  chmodSync(executable, 0o755);
  return { dir, executable };
}

test("probes the Snakemake CLI version", async () => {
  const fake = fakeSnakemake();
  try {
    const info = await probeSnakemake({ executable: fake.executable });
    assert.equal(info.version, "9.1.0");
    assert.equal(info.major, 9);
  } finally {
    rmSync(fake.dir, { recursive: true, force: true });
  }
});

test("lists targets and parses DAG JSON", async () => {
  const fake = fakeSnakemake();
  try {
    assert.deepEqual(await listTargets("Snakefile", { executable: fake.executable }), [
      "rule_a",
      "rule_b",
    ]);
    assert.deepEqual(await dagSnakefile("Snakefile", { executable: fake.executable }), {
      nodes: [],
      links: [],
    });
  } finally {
    rmSync(fake.dir, { recursive: true, force: true });
  }
});

test("runs with argv arrays and no shell", async () => {
  const fake = fakeSnakemake();
  try {
    const result = await runSnakemake(["--snakefile", "Snakefile", "--cores", "1"], {
      executable: fake.executable,
      cwd: fake.dir,
    });
    assert.equal(result.code, 0);
    const data = JSON.parse(result.stdout) as { args: string[]; cwd: string };
    assert.deepEqual(data.args, ["--snakefile", "Snakefile", "--cores", "1"]);
    assert.equal(data.cwd, realpathSync(fake.dir));
  } finally {
    rmSync(fake.dir, { recursive: true, force: true });
  }
});
