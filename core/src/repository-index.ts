import { join, resolve } from "node:path";

import { SchemaValidationError } from "./errors.js";
import type { ModuleMeta, Repository, Scene, SceneNode, SceneSource } from "./model.js";
import { loadRepository, loadScene, moduleDirectory } from "./model.js";
import { fetchRemoteRepository } from "./remote.js";

export interface RepositoryResolutionOptions {
  localRoots?: string[];
  fetch?: (repo: string, ref: SceneSource["ref"]) => Promise<Repository>;
  requireRemote?: boolean;
}

export const sourceKey = (source: SceneSource): string => {
  if (source.type === "local") return `local:${source.repo}`;
  return `github:${source.repo}@${source.ref.kind}:${source.ref.value}`;
};

/**
 * A scene embedded in a remote repository cannot refer to the user's local
 * filesystem. Treat local sources inside such a scene as belonging to the
 * containing remote repository; cross-repository modules must use github
 * sources explicitly.
 */
export function normalizeEmbeddedSources(
  scene: Scene,
  parentSource: SceneSource,
): void {
  if (parentSource.type !== "github") return;
  for (const node of scene.nodes) {
    if (node.source.type !== "local") continue;
    node.source = {
      type: "github",
      repo: parentSource.repo,
      manifest_version: node.source.manifest_version,
      path: node.source.path,
      ref: parentSource.ref,
    };
  }
}

export class RepositoryIndex {
  private readonly repositories = new Map<string, Repository>();
  private readonly localByName = new Map<string, Repository>();

  constructor(repositories: Repository[] = []) {
    for (const repository of repositories) this.add(repository);
  }

  add(repository: Repository, key?: string): void {
    if (key) {
      this.repositories.set(key, repository);
      return;
    }
    this.repositories.set(`local:${repository.manifest.name}`, repository);
    if (!this.localByName.has(repository.manifest.name)) {
      this.localByName.set(repository.manifest.name, repository);
    }
  }

  get(source: SceneSource): Repository {
    const repository = this.repositories.get(sourceKey(source));
    if (repository) return repository;
    if (source.type === "local") {
      const local = this.localByName.get(source.repo);
      if (local) return local;
    }
    throw new SchemaValidationError(
      `Repository is not available: ${source.type}:${source.repo}`,
    );
  }

  moduleForNode(node: SceneNode): { repository: Repository; module: ModuleMeta } {
    const repository = this.get(node.source);
    const expected = resolve(repository.root, node.source.path);
    const module = repository.modules.find(
      (candidate) => resolve(moduleDirectory(candidate)) === expected,
    );
    if (!module) {
      throw new SchemaValidationError(
        `Node ${node.id}: module not found in ${node.source.type}:${node.source.repo}: ${node.source.path}`,
      );
    }
    return { repository, module };
  }
}

export async function resolveRepositoryIndex(
  scene: Scene,
  options: RepositoryResolutionOptions = {},
): Promise<RepositoryIndex> {
  const index = new RepositoryIndex();
  const localNames = new Set<string>();
  for (const root of options.localRoots ?? []) {
    const repository = loadRepository(root);
    if (localNames.has(repository.manifest.name)) {
      throw new SchemaValidationError(
        `Duplicate local repository name: ${repository.manifest.name}`,
      );
    }
    localNames.add(repository.manifest.name);
    index.add(repository);
  }

  const fetchRepository =
    options.fetch ??
    ((repo: string, ref: SceneSource["ref"]) => fetchRemoteRepository(repo, ref));
  const processedScenes = new Set<string>();

  const processScene = async (current: Scene): Promise<void> => {
    for (const node of current.nodes) {
      const source = node.source;
      if (options.requireRemote && source.type !== "github") {
        throw new SchemaValidationError(
          `Published workflows require online modules: node '${node.name}' uses local repository '${source.repo}'`,
        );
      }

      let repository: Repository | undefined;
      try {
        repository = index.get(source);
      } catch {
        if (source.type === "github") {
          repository = await fetchRepository(source.repo, source.ref);
          index.add(repository, sourceKey(source));
        } else {
          throw new SchemaValidationError(
            `Local repository is not configured: ${source.repo}`,
          );
        }
      }

      const resolved = index.moduleForNode(node);
      const module = resolved.module;
      if (!module.scene) continue;
      const scenePath = join(moduleDirectory(module), module.scene);
      if (processedScenes.has(scenePath)) continue;
      processedScenes.add(scenePath);
      const embedded = loadScene(scenePath);
      normalizeEmbeddedSources(embedded, source);
      await processScene(embedded);
    }
  };

  await processScene(scene);
  return index;
}
