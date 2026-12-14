import { execFile } from "node:child_process";
import { promisify } from "node:util";

import { GrapevneError } from "./errors.js";

const execFileAsync = promisify(execFile);

export interface GitResult {
  status:
    | "success"
    | "error"
    | "none"
    | "some"
    | "up-to-date"
    | "ahead"
    | "behind"
    | "diverged"
    | "not-a-repo";
  message: string;
  [key: string]: unknown;
}

async function git(cwd: string, args: string[]): Promise<string> {
  try {
    const { stdout } = await execFileAsync("git", ["-C", cwd, ...args], {
      maxBuffer: 10 * 1024 * 1024,
    });
    return stdout.trim();
  } catch (error) {
    const detail =
      typeof error === "object" && error !== null && "stderr" in error
        ? String((error as { stderr?: unknown }).stderr ?? error)
        : String(error);
    throw new GrapevneError(`git ${args.join(" ")} failed`, {
      code: "GIT_ERROR",
      detail,
    });
  }
}

async function gitRaw(args: string[]): Promise<string> {
  try {
    const { stdout } = await execFileAsync("git", args, { maxBuffer: 10 * 1024 * 1024 });
    return stdout.trim();
  } catch (error) {
    const detail =
      typeof error === "object" && error !== null && "stderr" in error
        ? String((error as { stderr?: unknown }).stderr ?? error)
        : String(error);
    throw new GrapevneError(`git ${args.join(" ")} failed`, {
      code: "GIT_ERROR",
      detail,
    });
  }
}

async function isRepo(path: string): Promise<boolean> {
  try {
    return (await git(path, ["rev-parse", "--is-inside-work-tree"])) === "true";
  } catch {
    return false;
  }
}

function lines(value: string): string[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

export async function getRepoStatus(path: string, branch = "main"): Promise<GitResult> {
  if (!(await isRepo(path))) {
    return { status: "not-a-repo", message: "Not a valid git repository." };
  }
  try {
    await git(path, ["fetch", "origin"]);
    const counts = await git(path, [
      "rev-list",
      "--left-right",
      "--count",
      `${branch}...origin/${branch}`,
    ]);
    const [aheadRaw, behindRaw] = counts.split(/\s+/);
    const ahead = Number(aheadRaw ?? 0);
    const behind = Number(behindRaw ?? 0);
    if (ahead > 0 && behind > 0) {
      return {
        status: "diverged",
        message: `The branch '${branch}' has diverged from the remote. Manual intervention might be needed.`,
      };
    }
    if (ahead > 0) {
      return {
        status: "ahead",
        message: `The branch '${branch}' is ahead of the remote. You might want to push your changes.`,
      };
    }
    if (behind > 0) {
      return {
        status: "behind",
        message: `The branch '${branch}' is behind the remote. You might want to pull the latest changes.`,
      };
    }
    return {
      status: "up-to-date",
      message: `The branch '${branch}' is up-to-date with the remote.`,
    };
  } catch (error) {
    return { status: "error", message: `Error checking repo status: ${String(error)}` };
  }
}

export async function getUntrackedFiles(path: string): Promise<GitResult> {
  if (!(await isRepo(path))) {
    return { status: "error", message: "Not a valid git repository.", untracked_files: [] };
  }
  try {
    const files = lines(await git(path, ["ls-files", "--others", "--exclude-standard"]));
    return files.length
      ? { status: "some", message: "Untracked files found.", untracked_files: files }
      : { status: "none", message: "No untracked files found.", untracked_files: [] };
  } catch (error) {
    return {
      status: "error",
      message: `Error checking untracked files: ${String(error)}`,
      untracked_files: [],
    };
  }
}

export async function getTrackedFileChanges(path: string): Promise<GitResult> {
  if (!(await isRepo(path))) {
    return { status: "error", message: "Not a valid git repository." };
  }
  try {
    const output = await git(path, ["status", "--porcelain=v1"]);
    const modified = new Set<string>();
    const added = new Set<string>();
    const deleted = new Set<string>();
    for (const line of output.split("\n")) {
      if (!line) continue;
      const code = line.slice(0, 2);
      const file = line.slice(3).trim();
      if (!file || code === "??") continue;
      if (code.includes("D")) deleted.add(file);
      else if (code.includes("A")) added.add(file);
      else if (code.includes("M") || code.includes("R")) modified.add(file);
    }
    const all = [...modified, ...added, ...deleted];
    if (!all.length) {
      return { status: "none", message: "No tracked file changes found." };
    }
    return {
      status: "some",
      message: "Tracked file changes found.",
      modified_files: [...modified],
      added_files: [...added],
      deleted_files: [...deleted],
    };
  } catch (error) {
    return { status: "error", message: `Error checking tracked file changes: ${String(error)}` };
  }
}

async function isDirty(path: string): Promise<boolean> {
  return (await git(path, ["status", "--porcelain"])).length > 0;
}

export async function pull(path: string, branch = "main"): Promise<GitResult> {
  if (!(await isRepo(path))) return { status: "error", message: "Not a valid git repository." };
  try {
    if (await isDirty(path)) {
      return {
        status: "error",
        message: "Your repository has uncommitted changes. Commit or stash them before pulling.",
      };
    }
    await git(path, ["pull", "origin", branch]);
    return { status: "success", message: "Successfully pulled the latest changes." };
  } catch (error) {
    return { status: "error", message: `Error pulling the latest changes: ${String(error)}` };
  }
}

export async function push(path: string, branch = "main"): Promise<GitResult> {
  if (!(await isRepo(path))) return { status: "error", message: "Not a valid git repository." };
  try {
    if (await isDirty(path)) {
      return {
        status: "error",
        message: "Your repository has uncommitted changes. Commit or stash them before pushing.",
      };
    }
    await git(path, ["push", "origin", branch]);
    return { status: "success", message: "Successfully pushed the commits." };
  } catch (error) {
    return { status: "error", message: `Error pushing commits: ${String(error)}` };
  }
}

export async function stageFiles(path: string, files: string[]): Promise<GitResult> {
  if (!(await isRepo(path))) return { status: "error", message: "Not a valid git repository." };
  try {
    await git(path, ["add", "--", ...files]);
    return { status: "success", message: "Successfully staged the files.", staged_files: files };
  } catch (error) {
    return { status: "error", message: `Error staging files: ${String(error)}` };
  }
}

export async function unstageFiles(path: string, files: string[]): Promise<GitResult> {
  if (!(await isRepo(path))) return { status: "error", message: "Not a valid git repository." };
  try {
    await git(path, ["restore", "--staged", "--", ...files]);
    return { status: "success", message: "Successfully unstaged the files.", unstaged_files: files };
  } catch (error) {
    return { status: "error", message: `Error unstaging files: ${String(error)}` };
  }
}

async function commit(
  path: string,
  message: string,
  authorName?: string,
  authorEmail?: string,
): Promise<GitResult> {
  if (!(await isRepo(path))) return { status: "error", message: "Not a valid git repository." };
  try {
    const staged = await git(path, ["diff", "--cached", "--name-only"]);
    if (!staged) {
      return { status: "none", message: "No staged changes to commit." };
    }
    const args = ["commit", "-m", message];
    if (authorName && authorEmail) {
      args.unshift("-c", `user.name=${authorName}`, "-c", `user.email=${authorEmail}`);
    }
    await git(path, args);
    return { status: "success", message: "Successfully committed the changes.", commit_message: message };
  } catch (error) {
    return { status: "error", message: `Error committing files: ${String(error)}` };
  }
}

export async function commitStaged(
  path: string,
  message: string,
  authorName?: string,
  authorEmail?: string,
): Promise<GitResult> {
  return commit(path, message, authorName, authorEmail);
}

export async function commitAllChanges(
  path: string,
  message: string,
  authorName?: string,
  authorEmail?: string,
): Promise<GitResult> {
  if (!(await isRepo(path))) return { status: "error", message: "Not a valid git repository." };
  try {
    if (!(await isDirty(path))) return { status: "none", message: "No changes to commit." };
    await git(path, ["add", "--all"]);
    return await commit(path, message, authorName, authorEmail);
  } catch (error) {
    return { status: "error", message: `Error committing files: ${String(error)}` };
  }
}

export async function clone(url: string, target: string): Promise<GitResult> {
  try {
    await gitRaw(["clone", url, target]);
    return { status: "success", message: "Successfully cloned the repository." };
  } catch (error) {
    return { status: "error", message: `Error cloning repository: ${String(error)}` };
  }
}
