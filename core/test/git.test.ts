import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import {
  clone,
  commitAllChanges,
  commitStaged,
  getTrackedFileChanges,
  getUntrackedFiles,
  stageFiles,
  unstageFiles,
} from "../src/index.js";

function git(cwd: string, ...args: string[]): string {
  return execFileSync("git", ["-C", cwd, ...args], { encoding: "utf8" }).trim();
}

function createRepo(): string {
  const root = mkdtempSync(join(tmpdir(), "gvne-git-"));
  execFileSync("git", ["init", "-q", "-b", "main", root]);
  git(root, "config", "user.name", "Test");
  git(root, "config", "user.email", "test@example.com");
  writeFileSync(join(root, "file.txt"), "one\n");
  git(root, "add", "file.txt");
  git(root, "commit", "-q", "-m", "initial");
  return root;
}

test("stages, unstages and commits", async () => {
  const root = createRepo();
  try {
    writeFileSync(join(root, "new.txt"), "new\n");
    const untracked = await getUntrackedFiles(root);
    assert.deepEqual(untracked.untracked_files, ["new.txt"]);

    await stageFiles(root, ["new.txt"]);
    const changes = await getTrackedFileChanges(root);
    assert.equal(changes.status, "some");
    assert.deepEqual(changes.added_files, ["new.txt"]);

    await unstageFiles(root, ["new.txt"]);
    assert.equal((await getTrackedFileChanges(root)).status, "none");

    await stageFiles(root, ["new.txt"]);
    const committed = await commitStaged(root, "add new file");
    assert.equal(committed.status, "success");
    assert.equal(git(root, "log", "-1", "--pretty=%s"), "add new file");

    assert.equal((await commitStaged(root, "nothing")).status, "none");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("commitAllChanges commits tracked and untracked changes", async () => {
  const root = createRepo();
  try {
    writeFileSync(join(root, "file.txt"), "two\n");
    writeFileSync(join(root, "extra.txt"), "extra\n");
    const result = await commitAllChanges(root, "update all");
    assert.equal(result.status, "success");
    assert.equal(git(root, "status", "--porcelain"), "");
    assert.equal(git(root, "log", "-1", "--pretty=%s"), "update all");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("clones a local repository", async () => {
  const root = createRepo();
  const target = mkdtempSync(join(tmpdir(), "gvne-clone-"));
  try {
    const result = await clone(root, join(target, "copy"));
    assert.equal(result.status, "success");
    assert.equal(readFileSync(join(target, "copy", "file.txt"), "utf8"), "one\n");
  } finally {
    rmSync(root, { recursive: true, force: true });
    rmSync(target, { recursive: true, force: true });
  }
});
