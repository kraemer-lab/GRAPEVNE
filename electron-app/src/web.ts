import axios from 'axios';
import fs from 'fs';
import { parse as parseYaml } from 'yaml';
import path from 'path';

const HTTP_TIMEOUT_MS = 30_000;

const GetModulesList = async (
  url: Record<string, unknown> | Record<string, unknown>[],
): Promise<Array<Record<string, unknown>>> => {
  if (Array.isArray(url)) {
    const modules: Array<Record<string, unknown>> = [];
    for (const item of url) modules.push(...(await GetModulesList(item)));
    return modules;
  }
  switch (url['type']) {
    case 'github':
      return (await GetRemoteModulesGithubV2(String(url['repo']))) ?? [];
    case 'local':
      return GetLocalModules(String(url['repo']));
    default:
      throw new Error(`Invalid repository type: ${String(url['type'])}`);
  }
};

const GetLocalModulesV2 = (
  root_folder: string,
  manifest: Record<string, unknown>,
): Array<Record<string, unknown>> => {
  const modules: Array<Record<string, unknown>> = [];
  const entries = (manifest.modules ?? []) as Array<Record<string, unknown>>;
  for (const item of entries) {
    const modulePath = String(item.path ?? '');
    const moduleDir = path.join(root_folder, modulePath);
    const moduleFile = path.join(moduleDir, 'module.yaml');
    if (!modulePath || !fs.existsSync(moduleFile)) continue;
    let module: Record<string, unknown>;
    try {
      module = parseYaml(fs.readFileSync(moduleFile, 'utf8')) as Record<string, unknown>;
    } catch {
      continue;
    }
    const params = (module.params ?? {}) as Record<string, unknown>;
    const defaultsFile = params.defaults;
    let values: Record<string, unknown> = {};
    if (typeof defaultsFile === 'string') {
      const defaultsPath = path.join(moduleDir, defaultsFile);
      if (fs.existsSync(defaultsPath)) {
        try {
          values =
            (parseYaml(fs.readFileSync(defaultsPath, 'utf8')) as Record<string, unknown>) ?? {};
        } catch {
          values = {};
        }
      }
    }
    const ports = (module.ports ?? []) as Record<string, unknown>[];
    const outputs = (module.outputs ?? []) as Record<string, unknown>[];
    let params_schema: Record<string, unknown> | undefined;
    if (typeof params.schema === 'string') {
      const schemaPath = path.join(moduleDir, params.schema);
      if (fs.existsSync(schemaPath)) {
        try {
          params_schema = JSON.parse(fs.readFileSync(schemaPath, 'utf8')) as Record<
            string,
            unknown
          >;
        } catch {
          params_schema = undefined;
        }
      }
    }
    const entrypoint = String(module.entrypoint ?? 'workflow/Snakefile');
    const parts = modulePath.split('/');
    modules.push({
      name: module.name,
      title: module.title,
      version: module.version,
      description: module.description,
      docstring: module.description,
      type: ports.length ? 'module' : 'source',
      org: parts.length > 1 ? parts[1] : String(manifest.name ?? 'local'),
      repo: {
        type: 'local',
        listing_type: 'DirectoryListing',
        url: root_folder,
      },
      source: {
        type: 'local',
        repo: manifest.name,
        manifest_version: 2,
        path: modulePath,
        ref: { kind: 'branch', value: 'main' },
      },
      ports,
      outputs,
      params_schema,
      composite: Boolean(module.scene),
      scene: module.scene,
      config: {
        snakefile: path.join(moduleDir, entrypoint),
        config: values,
      },
    });
  }
  return modules;
};

const GetLocalModules = (root_folder: string): Array<Record<string, unknown>> => {
  const manifest_file = path.join(path.resolve(root_folder), 'grapevne.repo.yaml');
  if (!fs.existsSync(manifest_file)) {
    console.warn('Skipping non-v2 local repository:', root_folder);
    return [];
  }
  const manifest = parseYaml(fs.readFileSync(manifest_file, 'utf8')) as Record<string, unknown>;
  return GetLocalModulesV2(path.resolve(root_folder), manifest);
};

const GetRawGithubFile = async (url: string): Promise<string | null> => {
  try {
    const response = await axios.get(url, { responseType: 'text', timeout: HTTP_TIMEOUT_MS });
    return typeof response.data === 'string' ? response.data : null;
  } catch {
    return null;
  }
};

const GetRemoteModulesGithubV2 = async (
  repo: string,
  branch = 'main',
): Promise<Record<string, unknown>[] | null> => {
  const base = ['https://raw.githubusercontent.com', repo, branch].join('/');
  const manifest_text = await GetRawGithubFile(`${base}/grapevne.repo.yaml`);
  if (!manifest_text) return null;

  let manifest: Record<string, unknown>;
  try {
    manifest = parseYaml(manifest_text) as Record<string, unknown>;
  } catch {
    return null;
  }
  if (manifest.schema_version !== 2 || !Array.isArray(manifest.modules)) return null;

  const modules: Array<Record<string, unknown>> = [];
  for (const item of manifest.modules as Array<Record<string, unknown>>) {
    const module_path = String(item.path ?? '');
    if (!module_path) continue;
    const module_text = await GetRawGithubFile(`${base}/${module_path}/module.yaml`);
    if (!module_text) continue;
    let module: Record<string, unknown>;
    try {
      module = parseYaml(module_text) as Record<string, unknown>;
    } catch {
      continue;
    }

    const params = (module.params ?? {}) as Record<string, unknown>;
    let values: Record<string, unknown> = {};
    if (typeof params.defaults === 'string') {
      const defaults_text = await GetRawGithubFile(`${base}/${module_path}/${params.defaults}`);
      if (defaults_text) {
        try {
          values = (parseYaml(defaults_text) as Record<string, unknown>) ?? {};
        } catch {
          values = {};
        }
      }
    }

    const ports = (module.ports ?? []) as Record<string, unknown>[];
    const outputs = (module.outputs ?? []) as Record<string, unknown>[];
    let params_schema: Record<string, unknown> | undefined;
    if (typeof params.schema === 'string') {
      const schema_text = await GetRawGithubFile(`${base}/${module_path}/${params.schema}`);
      if (schema_text) {
        try {
          params_schema = JSON.parse(schema_text) as Record<string, unknown>;
        } catch {
          params_schema = undefined;
        }
      }
    }
    const entrypoint = String(module.entrypoint ?? 'workflow/Snakefile');
    const parts = module_path.split('/');
    modules.push({
      name: module.name,
      title: module.title,
      version: module.version,
      description: module.description,
      docstring: module.description,
      type: ports.length ? 'module' : 'source',
      org: parts.length > 1 ? parts[1] : repo,
      repo: {
        type: 'github',
        listing_type: 'DirectoryListing',
        url: repo,
      },
      source: {
        type: 'github',
        repo,
        manifest_version: 2,
        path: module_path,
        ref: { kind: 'branch', value: branch },
      },
      ports,
      outputs,
      params_schema,
      composite: Boolean(module.scene),
      scene: module.scene,
      config: {
        snakefile: {
          function: 'github',
          args: [repo],
          kwargs: { path: `${module_path}/${entrypoint}`, branch },
        },
        config: values,
      },
    });
  }
  return modules;
};

export { GetLocalModules, GetModulesList, GetRemoteModulesGithubV2 };
module.exports = { GetLocalModules, GetModulesList, GetRemoteModulesGithubV2 };
export default module.exports;
