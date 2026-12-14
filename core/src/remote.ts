import { createHash } from "node:crypto";
import { existsSync, mkdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, isAbsolute, join, normalize, relative } from "node:path";

import JSZip from "jszip";

import { GrapevneError } from "./errors.js";
import { loadRepository, type Repository, type SceneRef } from "./model.js";

const REPOSITORY_PATTERN = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

export interface RemoteRepositoryOptions {
  cacheDir?: string;
  commit?: string;
  refresh?: boolean;
  fetch?: typeof fetch;
  url?: string;
}

export function cacheRoot(): string {
  if (process.env.GRAPEVNE_CACHE_DIR) return process.env.GRAPEVNE_CACHE_DIR;
  const base = process.env.XDG_CACHE_HOME ?? join(homedir(), ".cache");
  return join(base, "grapevne");
}

function cacheName(repo: string, ref: SceneRef): string {
  const digest = createHash("sha256").update(`${ref.kind}:${ref.value}`).digest("hex").slice(0, 12);
  const safe = ref.value.replace(/[^A-Za-z0-9_.-]/g, "_");
  return `${ref.kind}-${safe}-${digest}`;
}

export function remoteCacheDir(repo: string, ref: SceneRef): string {
  return join(cacheRoot(), "repos", repo.replace("/", "__"), cacheName(repo, ref));
}

export function codeloadUrl(repo: string, ref: SceneRef): string {
  const refPath =
    ref.kind === "branch"
      ? `refs/heads/${ref.value}`
      : ref.kind === "tag"
        ? `refs/tags/${ref.value}`
        : ref.value;
  const encoded = refPath.split("/").map((part) => encodeURIComponent(part)).join("/");
  return `https://codeload.github.com/${repo}/zip/${encoded}`;
}

function validateRepo(repo: string): void {
  if (!REPOSITORY_PATTERN.test(repo)) {
    throw new GrapevneError(`Invalid GitHub repository: ${repo}`, {
      code: "REMOTE_SOURCE_INVALID",
      exitCode: 2,
    });
  }
}

export async function resolveRemoteRef(
  repo: string,
  ref: SceneRef,
  options: { fetch?: typeof fetch } = {},
): Promise<string> {
  validateRepo(repo);
  return resolveCommit(repo, ref, options.fetch ?? fetch);
}

async function resolveCommit(
  repo: string,
  ref: SceneRef,
  fetchImpl: typeof fetch,
  override?: string,
): Promise<string> {
  if (override) return override;
  if (ref.kind === "commit") return ref.value;
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "grapevne-core",
  };
  if (process.env.GRAPEVNE_GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GRAPEVNE_GITHUB_TOKEN}`;
  }
  const response = await fetchImpl(
    `https://api.github.com/repos/${repo}/commits/${ref.value.split("/").map((part) => encodeURIComponent(part)).join("/")}`,
    { headers },
  );
  if (!response.ok) {
    throw new GrapevneError(`Unable to resolve ${repo}@${ref.value}: HTTP ${response.status}`, {
      code: "REMOTE_FETCH_FAILED",
      detail: { repo, ref, status: response.status },
    });
  }
  const data = (await response.json()) as { sha?: unknown };
  if (typeof data.sha !== "string" || !data.sha) {
    throw new GrapevneError(`GitHub did not return a commit for ${repo}@${ref.value}`, {
      code: "REMOTE_FETCH_FAILED",
    });
  }
  return data.sha;
}

export async function fetchRemoteRepository(
  repo: string,
  ref: SceneRef,
  options: RemoteRepositoryOptions = {},
): Promise<Repository> {
  validateRepo(repo);
  const fetchImpl = options.fetch ?? fetch;
  const commit = await resolveCommit(repo, ref, fetchImpl, options.commit);
  const resolved: SceneRef = { kind: "commit", value: commit };
  const target = options.cacheDir ?? remoteCacheDir(repo, resolved);
  if (!options.refresh && existsSync(join(target, "grapevne.repo.yaml"))) {
    const repository = loadRepository(target);
    repository.commit = commit;
    return repository;
  }

  const url = options.url ?? codeloadUrl(repo, resolved);
  const response = await fetchImpl(url, {
    headers: { "User-Agent": "grapevne-core" },
  });
  if (!response.ok) {
    throw new GrapevneError(`Unable to fetch ${repo}@${ref.value}: HTTP ${response.status}`, {
      code: "REMOTE_FETCH_FAILED",
      detail: { repo, ref, url, status: response.status },
    });
  }

  const zip = await JSZip.loadAsync(Buffer.from(await response.arrayBuffer()));
  const files = Object.values(zip.files).filter((entry) => !entry.dir);
  if (files.length === 0) {
    throw new GrapevneError(`Remote archive for ${repo}@${ref.value} is empty`, {
      code: "REMOTE_FETCH_FAILED",
    });
  }

  const slash = files[0].name.indexOf("/");
  const prefix = slash === -1 ? "" : files[0].name.slice(0, slash);
  const temp = `${target}.tmp-${process.pid}-${Date.now()}`;
  rmSync(temp, { recursive: true, force: true });
  mkdirSync(temp, { recursive: true });

  try {
    for (const entry of files) {
      const relativeName = prefix ? entry.name.slice(prefix.length + 1) : entry.name;
      if (!relativeName) continue;
      const normalized = normalize(relativeName);
      if (isAbsolute(normalized) || normalized.startsWith("..")) {
        throw new GrapevneError(`Remote archive contains an unsafe path: ${entry.name}`, {
          code: "REMOTE_SOURCE_INVALID",
        });
      }
      const output = join(temp, normalized);
      const rel = relative(temp, output);
      if (rel.startsWith("..") || isAbsolute(rel)) {
        throw new GrapevneError(`Remote archive escapes the cache directory: ${entry.name}`, {
          code: "REMOTE_SOURCE_INVALID",
        });
      }
      mkdirSync(dirname(output), { recursive: true });
      writeFileSync(output, await entry.async("nodebuffer"));
    }

    rmSync(target, { recursive: true, force: true });
    mkdirSync(dirname(target), { recursive: true });
    renameSync(temp, target);
  } catch (error) {
    rmSync(temp, { recursive: true, force: true });
    throw error;
  }

  const repository = loadRepository(target);
  repository.commit = commit;
  return repository;
}
