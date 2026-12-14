import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";

import JSZip from "jszip";

import { buildScene } from "../src/build.js";
import { loadScene } from "../src/model.js";
import { writeLockfile } from "../src/lock.js";
import { fetchRemoteRepository, resolveRemoteRef } from "../src/remote.js";
import { RepositoryIndex, sourceKey } from "../src/repository-index.js";

const example = resolve("..", "examples", "v2-repo");

function addDirectory(zip: JSZip, root: string, current = "grapevne-modules-main"): void {
  for (const entry of readdirSync(join(root, current.split("/").slice(1).join("/")), {
    withFileTypes: true,
  })) {
    const relative = `${current}/${entry.name}`;
    const source = join(root, relative.split("/").slice(1).join("/"));
    if (entry.isDirectory()) {
      addDirectory(zip, root, relative);
    } else {
      zip.file(relative, readFileSync(source));
    }
  }
}

test("fetchRemoteRepository extracts, caches and builds a remote repository", async () => {
  const zip = new JSZip();
  zip.file(
    "grapevne-modules-main/grapevne.repo.yaml",
    readFileSync(join(example, "grapevne.repo.yaml"), "utf8").replace(
      "name: test-repo",
      "name: grapevne-modules",
    ),
  );
  for (const directory of ["modules", "scenes", "golden"]) {
    addDirectory(zip, example, `grapevne-modules-main/${directory}`);
  }
  const archive = await zip.generateAsync({ type: "nodebuffer" });
  const cache = mkdtempSync(join(tmpdir(), "gvne-remote-"));

  const commit = "0123456789abcdef0123456789abcdef01234567";
  try {
    let calls = 0;
    const repo = await fetchRemoteRepository(
      "kraemer-lab/grapevne-modules",
      { kind: "branch", value: "main" },
      {
        cacheDir: cache,
        refresh: true,
        fetch: async (input) => {
          calls += 1;
          if (String(input).includes("api.github.com")) {
            return new Response(JSON.stringify({ sha: commit }), {
              status: 200,
              headers: { "content-type": "application/json" },
            });
          }
          return new Response(archive);
        },
      },
    );
    assert.equal(repo.manifest.name, "grapevne-modules");
    assert.deepEqual(
      repo.modules.map((module) => module.name),
      ["copy_run", "touch", "pipeline"],
    );

    const cached = await fetchRemoteRepository(
      "kraemer-lab/grapevne-modules",
      { kind: "branch", value: "main" },
      {
        cacheDir: cache,
        commit,
        fetch: async () => {
          throw new Error("cache should be used");
        },
      },
    );
    assert.equal(calls, 2);
    assert.equal(cached.manifest.name, "grapevne-modules");

    const scene = loadScene(join(cache, "scenes", "flat.json"));
    for (const node of scene.nodes) {
      node.source = {
        type: "github",
        repo: "kraemer-lab/grapevne-modules",
        manifest_version: 2,
        path: node.source.path,
        ref: { kind: "commit", value: commit },
      };
    }
    const repositories = new RepositoryIndex();
    repositories.add(cached, sourceKey(scene.nodes[0].source));
    buildScene(scene, repositories, join(cache, "build"));
    assert.equal(existsSync(join(cache, "build", "workflow", "grapevne_helper.py")), true);
    assert.equal(statSync(join(cache, "build", "workflow", "Snakefile")).isFile(), true);

    const lock = writeLockfile(scene, repositories, join(cache, "grapevne.lock.json"));
    assert.equal(lock.modules, 2);
    const data = JSON.parse(readFileSync(lock.path, "utf8")) as {
      modules: Array<{ commit: string }>;
    };
    assert.equal(data.modules[0].commit, commit);
  } finally {
    rmSync(cache, { recursive: true, force: true });
  }
});

test("resolveRemoteRef resolves branches and tags to commits", async () => {
  const calls: string[] = [];
  const commit = "89abcdef0123456789abcdef0123456789abcdef";
  const resolved = await resolveRemoteRef(
    "kraemer-lab/grapevne-modules",
    { kind: "branch", value: "main" },
    {
      fetch: async (input) => {
        calls.push(String(input));
        return new Response(JSON.stringify({ sha: commit }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      },
    },
  );
  assert.equal(resolved, commit);
  assert.equal(calls.length, 1);
  assert.match(calls[0], /api\.github\.com\/repos\/kraemer-lab\/grapevne-modules\/commits\/main$/);
});
