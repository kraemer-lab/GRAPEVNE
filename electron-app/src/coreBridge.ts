import fs from 'fs';
import JSZip from 'jszip';
import os from 'os';
import path from 'path';
import { parse as parseYaml, stringify as stringifyYaml } from 'yaml';

import { Core } from './coreModule';
import { ensureRuntime, runtimeEnvironment } from './runtime';

export interface SceneDocument {
  schema_version: 2;
  nodes: unknown[];
  edges: unknown[];
  [key: string]: unknown;
}

export const IsV2Scene = (content: unknown): content is SceneDocument => {
  if (typeof content !== 'object' || content === null) return false;
  const scene = content as Record<string, unknown>;
  return scene.schema_version === 2 && Array.isArray(scene.nodes) && Array.isArray(scene.edges);
};

const AddFolderToZip = (zip: JSZip, folder: string, current = '') => {
  for (const entry of fs.readdirSync(path.join(folder, current), { withFileTypes: true })) {
    const relative = path.join(current, entry.name);
    if (entry.isDirectory()) {
      AddFolderToZip(zip, folder, relative);
    } else {
      zip.file(relative.split(path.sep).join('/'), fs.readFileSync(path.join(folder, relative)));
    }
  }
};

export const RuntimeEnv = (env: Record<string, string>): NodeJS.ProcessEnv => {
  const base = runtimeEnvironment();
  const merged: NodeJS.ProcessEnv = { ...base, ...env };
  const pathVar = 'PATH';
  const userPath = env.PATH ?? env.Path;
  delete merged.PATH;
  delete merged.Path;
  merged[pathVar] = [userPath, base[pathVar]].filter(Boolean).join(path.delimiter);
  return merged;
};

export const RunV2Snakemake = async (
  args: string[],
  cwd: string,
  env: Record<string, string>,
  onStdout: (line: string) => void,
  onStderr: (line: string) => void,
) => {
  const runtime = await ensureRuntime(onStdout);
  const core = await Core();
  return core.runSnakemake(args, {
    cwd,
    executable: runtime.snakemake,
    env: RuntimeEnv(env),
    onStdout,
    onStderr,
  });
};

export const ResolveV2ModuleSource = async (
  source: Record<string, unknown>,
  requested?: Record<string, unknown>,
): Promise<Record<string, unknown>> => {
  if (source['type'] !== 'github') {
    throw new Error('Only remote GitHub modules can be resolved');
  }
  const repo = String(source['repo'] ?? '');
  const current = source['ref'] as
    | { kind: 'branch' | 'tag' | 'commit'; value: string }
    | undefined;
  if (!repo || !current || !current.kind || !current.value) {
    throw new Error('Module source has no valid ref');
  }

  // A commit ref has no tracking branch in the v2 scene. For the update UX,
  // compare it with the repository's main branch. Branch/tag refs resolve to
  // their current commit and can then be pinned. An explicit target is useful
  // for callers that already know the ref they want and for offline checks.
  const target = (requested as typeof current | undefined) ??
    (current.kind === 'commit' ? { kind: 'branch' as const, value: 'main' } : current);
  const core = await Core();
  const commit = String(await core.resolveRemoteRef(repo, target));
  return {
    repo,
    ref: target,
    commit,
    current,
    update_available: current.kind === 'commit' && current.value !== commit,
  };
};

export const GetV2ModuleScene = async (
  source: Record<string, unknown>,
  repoRoot?: string,
): Promise<Record<string, unknown>> => {
  const core = await Core();
  const sourceType = String(source['type'] ?? '');
  const ref = source['ref'] as { kind: 'branch' | 'tag' | 'commit'; value: string } | undefined;
  if (!ref || !ref.kind || !ref.value) throw new Error('Module source has no valid ref');

  let repository: Record<string, any>;
  if (sourceType === 'github') {
    repository = await core.fetchRemoteRepository(String(source['repo']), ref);
  } else if (sourceType === 'local' && repoRoot) {
    repository = core.loadRepository(repoRoot);
  } else {
    throw new Error('Unable to resolve a repository for this module');
  }

  const sourcePath = String(source['path'] ?? '').replace(/\\/g, '/');
  const module = (repository.modules as Array<Record<string, any>>).find((candidate) => {
    const modulePath = path
      .relative(repository.root as string, core.moduleDirectory(candidate))
      .split(path.sep)
      .join('/');
    return modulePath === sourcePath;
  });
  if (!module) throw new Error(`Module not found in repository: ${sourcePath}`);
  if (!module.scene) throw new Error(`${module.name} is not a composite module`);

  const moduleDir = core.moduleDirectory(module);
  const scenePath = path.join(moduleDir, module.scene as string);
  const scene = JSON.parse(fs.readFileSync(scenePath, 'utf8')) as Record<string, unknown>;
  return {
    scene,
    module: {
      name: module.name,
      title: module.title,
      path: module.path,
      scene: module.scene,
      ports: module.ports,
      outputs: module.outputs,
    },
  };
};

export const ForkV2Module = async (
  source: Record<string, unknown>,
  destinationRepo: string,
  sourceRepoRoot?: string,
): Promise<Record<string, unknown>> => {
  if (!destinationRepo) throw new Error('A destination repository is required');
  const core = await Core();
  const ref = source['ref'] as { kind: 'branch' | 'tag' | 'commit'; value: string } | undefined;
  let repository: Record<string, any>;
  if (source['type'] === 'github') {
    if (!ref || !ref.kind || !ref.value) throw new Error('Module source has no valid ref');
    repository = await core.fetchRemoteRepository(String(source['repo']), ref);
  } else if (source['type'] === 'local' && sourceRepoRoot) {
    repository = core.loadRepository(sourceRepoRoot);
  } else {
    throw new Error('Unable to resolve the source repository');
  }
  const sourcePath = String(source['path'] ?? '').replace(/\\/g, '/');
  const module = (repository.modules as Array<Record<string, any>>).find((candidate) => {
    const modulePath = path
      .relative(repository.root as string, core.moduleDirectory(candidate))
      .split(path.sep)
      .join('/');
    return modulePath === sourcePath;
  });
  if (!module) throw new Error(`Module not found in repository: ${sourcePath}`);

  const destinationRoot = path.resolve(destinationRepo);
  const manifestPath = path.join(destinationRoot, 'grapevne.repo.yaml');
  if (!fs.existsSync(manifestPath)) throw new Error('Destination is not a v2 repository');
  const destinationModule = path.resolve(destinationRoot, sourcePath);
  if (!destinationModule.startsWith(`${destinationRoot}${path.sep}`)) {
    throw new Error('Invalid module path');
  }
  if (fs.existsSync(destinationModule)) {
    throw new Error(`Destination module already exists: ${sourcePath}`);
  }
  fs.mkdirSync(path.dirname(destinationModule), { recursive: true });
  fs.cpSync(core.moduleDirectory(module), destinationModule, { recursive: true });

  const manifest = (parseYaml(fs.readFileSync(manifestPath, 'utf8')) as Record<string, any>) ?? {};
  const modules = Array.isArray(manifest.modules) ? manifest.modules : [];
  if (!modules.some((entry: Record<string, unknown>) => entry.path === sourcePath)) {
    modules.push({ path: sourcePath, version: module.version });
  }
  manifest.modules = modules;
  fs.writeFileSync(manifestPath, stringifyYaml(manifest, { lineWidth: -1 }), 'utf8');

  const destination = core.loadRepository(destinationRoot);
  const copied = (destination.modules as Array<Record<string, any>>).find((candidate) => {
    const modulePath = path
      .relative(destination.root as string, core.moduleDirectory(candidate))
      .split(path.sep)
      .join('/');
    return modulePath === sourcePath;
  });
  if (!copied) throw new Error('Forked module could not be loaded');
  let scene: Record<string, unknown> | undefined;
  if (copied.scene) {
    const scenePath = path.join(core.moduleDirectory(copied), copied.scene as string);
    scene = JSON.parse(fs.readFileSync(scenePath, 'utf8')) as Record<string, unknown>;
  }
  return {
    scene,
    module: {
      name: copied.name,
      title: copied.title,
      path: copied.path,
      scene: copied.scene,
      ports: copied.ports,
      outputs: copied.outputs,
    },
    source: {
      ...source,
      type: 'local',
      repo: destination.manifest.name,
      ref: { kind: 'branch', value: 'main' },
    },
    repoRoot: destinationRoot,
  };
};

export const SaveV2ModuleScene = async (
  source: Record<string, unknown>,
  repoRoot: string | undefined,
  scene: Record<string, unknown>,
): Promise<Record<string, unknown>> => {
  if (source['type'] !== 'local' || !repoRoot) {
    throw new Error('Only local modules can be edited in place');
  }
  const core = await Core();
  const repository = core.loadRepository(repoRoot);
  const sourcePath = String(source['path'] ?? '').replace(/\\/g, '/');
  const module = (repository.modules as Array<Record<string, any>>).find((candidate) => {
    const modulePath = path
      .relative(repository.root as string, core.moduleDirectory(candidate))
      .split(path.sep)
      .join('/');
    return modulePath === sourcePath;
  });
  if (!module) throw new Error(`Module not found in repository: ${sourcePath}`);
  if (!module.scene) throw new Error(`${module.name} is not a composite module`);
  core.validateDocument(scene, 'scene', String(module.scene));
  const scenePath = path.join(core.moduleDirectory(module), module.scene as string);
  fs.writeFileSync(scenePath, `${JSON.stringify(scene, null, 2)}\n`, 'utf8');
  return { path: scenePath };
};

export const BuildV2SceneTo = async (
  scene: SceneDocument,
  localRoots: string[],
  output: string,
  withLockfile = true,
  publish = false,
): Promise<string> => {
  const core = await Core();
  const repositories = await core.resolveRepositoryIndex(scene as never, {
    localRoots,
    requireRemote: publish,
  });
  core.buildScene(scene as never, repositories, output);
  if (withLockfile) {
    core.writeLockfile(scene as never, repositories, path.join(output, 'grapevne.lock.json'));
  }
  return output;
};

export const BuildV2SceneZip = async (
  scene: SceneDocument,
  localRoots: string[],
  publish = false,
): Promise<{ folder: string; zip: Buffer; name: string }> => {
  const core = await Core();
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'gvne-build-'));
  const repositories = await core.resolveRepositoryIndex(scene as never, {
    localRoots,
    requireRemote: publish,
  });
  core.buildScene(scene as never, repositories, folder);
  core.writeLockfile(scene as never, repositories, path.join(folder, 'grapevne.lock.json'));
  fs.writeFileSync(
    path.join(folder, 'scene.json'),
    `${JSON.stringify(scene, null, 2)}\n`,
    'utf8',
  );
  const name = core.writeWorkflowBundle(folder, scene as never) as string;
  const zip = new JSZip();
  AddFolderToZip(zip, folder);
  return { folder, zip: await zip.generateAsync({ type: 'nodebuffer' }), name };
};
