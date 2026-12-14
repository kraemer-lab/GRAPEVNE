import fs from 'fs';
import os from 'os';
import path from 'path';
import web from './web';

import { dialog, IpcMainInvokeEvent, shell } from 'electron';
import {
  BuildV2SceneTo,
  BuildV2SceneZip,
  ForkV2Module,
  GetV2ModuleScene,
  IsV2Scene,
  ResolveV2ModuleSource,
  RunV2Snakemake,
  SaveV2ModuleScene,
} from './coreBridge';
import { Core } from './coreGit';
import { Build, CondaSearch, INewModuleState, LoadModule } from './newmodule';
import { cancelRuntimeWork, ensureRuntime, runtimeStatus } from './runtime';

async function loadStore() {
  const { default: Store } = await import('electron-store');
  return new Store();
}

type Event = IpcMainInvokeEvent;
type Query = Record<string, unknown>;

///////////////////////////////////////////////////////////////////////////////
// Utility functions
///////////////////////////////////////////////////////////////////////////////

const ErrorReturn = (query: string, err: unknown) => {
  console.error(query, err);
  const error = err as {
    response?: { status?: number | string; statusText?: string };
    message?: string;
  } | null;
  let body = '';
  if (err === undefined || err === null) body = 'undefined error';
  else if (error?.response !== undefined) {
    body = `${error.response.status ?? ''}: ${error.response.statusText ?? ''}`.trim();
  } else if (error?.message !== undefined) body = `: ${error.message}`;
  else body = `: ${String(err)}`;

  return {
    query,
    body: { msg: 'ERROR ' + body },
    returncode: 1,
  };
};

///////////////////////////////////////////////////////////////////////////////
// Display query handlers
///////////////////////////////////////////////////////////////////////////////

export async function display_FolderInfo(
  event: Event,
  query: Query,
  stderr_callback: (cmd: string) => void,
) {
  const content = String((query['data'] as Query)?.['content'] ?? '.');
  let entries: import('fs').Dirent[] = [];
  try {
    entries = fs.readdirSync(content, { withFileTypes: true });
  } catch {
    entries = [];
  }
  const visible = entries.filter((entry) => !entry.name.startsWith('.'));
  const directories = visible
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  const files = visible
    .filter((entry) => !entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  const body = JSON.stringify({
    foldername: content,
    contents: [
      ...directories.map((name) => ({ name, isdir: true })),
      ...files.map((name) => ({ name, isdir: false })),
    ],
  });
  return { query: query['query'], body, returncode: 0 };
}

export async function display_SelectFolder(
  event: Event,
  path: string,
  win: Electron.BrowserWindow,
) {
  const result = await dialog.showOpenDialog(win, {
    defaultPath: path,
    properties: ['openDirectory', 'createDirectory'],
  });
  return result.filePaths;
}

export async function display_SelectFile(event: Event, path: string, win: Electron.BrowserWindow) {
  const result = await dialog.showOpenDialog(win, {
    defaultPath: path,
    properties: ['openFile'],
  });
  return result.filePaths;
}

///////////////////////////////////////////////////////////////////////////////
// Builder query handlers
///////////////////////////////////////////////////////////////////////////////

export async function builder_GetRemoteModules(event: Event, query: Query) {
  try {
    const modules = await web.GetModulesList(((query['data'] as Query)['content'] as Query)['url']);
    return {
      query: 'builder/get-remote-modules',
      body: modules,
      returncode: 0,
    };
  } catch (err) {
    return ErrorReturn(query.query as string, err as Query);
  }
}

export async function builder_ResolveModuleSource(event: Event, query: Query) {
  try {
    const data = query['data'] as Query;
    const body = await ResolveV2ModuleSource(
      data['source'] as Query,
      data['target'] as Query | undefined,
    );
    return { query: query['query'], body, returncode: 0 };
  } catch (err) {
    return ErrorReturn(query['query'] as string, err as Query);
  }
}

export async function builder_GetModuleScene(event: Event, query: Query) {
  try {
    const data = query['data'] as Query;
    const body = await GetV2ModuleScene(
      data['source'] as Query,
      typeof data['repoRoot'] === 'string' ? data['repoRoot'] : undefined,
    );
    return { query: query['query'], body, returncode: 0 };
  } catch (err) {
    return ErrorReturn(query['query'] as string, err as Query);
  }
}

export async function builder_SaveModuleScene(event: Event, query: Query) {
  try {
    const data = query['data'] as Query;
    const body = await SaveV2ModuleScene(
      data['source'] as Query,
      typeof data['repoRoot'] === 'string' ? data['repoRoot'] : undefined,
      data['scene'] as Query,
    );
    return { query: query['query'], body, returncode: 0 };
  } catch (err) {
    return ErrorReturn(query['query'] as string, err as Query);
  }
}

export async function builder_ForkModule(event: Event, query: Query) {
  try {
    const data = query['data'] as Query;
    const body = await ForkV2Module(
      data['source'] as Query,
      String(data['destinationRepo'] ?? ''),
      typeof data['repoRoot'] === 'string' ? data['repoRoot'] : undefined,
    );
    return { query: query['query'], body, returncode: 0 };
  } catch (err) {
    return ErrorReturn(query['query'] as string, err as Query);
  }
}

const UnsupportedBuild = (query: Query): Record<string, unknown> => ({
  query: query['query'],
  body: {},
  data: { stderr: 'Only v2 scenes are supported.' },
  returncode: 1,
});

const LocalRoots = (data: Query | undefined): string[] => {
  const roots = data?.['localRepositories'];
  if (Array.isArray(roots)) {
    return roots.filter((root): root is string => typeof root === 'string');
  }
  const repoRoot = data?.['repoRoot'];
  return typeof repoRoot === 'string' ? [repoRoot] : [];
};

const TryBuildV2 = async (query: Query): Promise<Record<string, unknown> | null> => {
  const data = query['data'] as Query | undefined;
  const content = data?.['content'];
  if (!IsV2Scene(content)) return null;
  const localRoots = LocalRoots(data);
  const publish = data?.['publish'] === true;

  try {
    const buildPath = data?.['build_path'];
    if (typeof buildPath === 'string' && buildPath.length > 0) {
      const folder = await BuildV2SceneTo(content, localRoots, buildPath, false, publish);
      return {
        query: query['query'],
        body: { folder, workdir: folder },
        returncode: 0,
      };
    }

    const { folder, zip, name } = await BuildV2SceneZip(content, localRoots, publish);
    const filename = `gvne-${name}.zip`;
    const zipfile = path.join(os.tmpdir(), `gvne-build-${Date.now()}.zip`);
    fs.writeFileSync(zipfile, zip);
    return {
      query: query['query'],
      body: { folder, workdir: folder, zipfile, filename },
      returncode: 0,
    };
  } catch (err) {
    return {
      query: query['query'],
      body: {},
      data: { stderr: String(err) },
      returncode: 1,
    };
  }
};

export async function builder_BuildAsModule(
  event: Event,
  query: Query,
  stderr_callback: (cmd: string) => void,
) {
  const v2 = await TryBuildV2(query);
  if (!v2) {
    return UnsupportedBuild(query);
  }
  const zipfile = (v2['body'] as Query)['zipfile'] as string | undefined;
  if (zipfile) v2['zip'] = fs.readFileSync(zipfile, { encoding: 'base64' });
  return v2;
}

export async function builder_BuildAsWorkflow(
  event: Event,
  query: Query,
  stderr_callback: (cmd: string) => void,
) {
  const v2 = await TryBuildV2(query);
  if (!v2) {
    return UnsupportedBuild(query);
  }
  const zipfile = (v2['body'] as Query)['zipfile'] as string | undefined;
  if (zipfile) v2['zip'] = fs.readFileSync(zipfile, { encoding: 'base64' });
  return v2;
}

const TryBuildV2Run = async (query: Query): Promise<Record<string, unknown> | null> => {
  const data = query['data'] as Query | undefined;
  const content = data?.['content'];
  if (!IsV2Scene(content)) return null;
  try {
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'gvne-test-'));
    await BuildV2SceneTo(content, LocalRoots(data), folder);
    const args = String(data?.['args'] ?? '').trim();
    const extra = args.length ? args.split(/\s+/) : ['--cores', '1', '--use-conda'];
    const argv = ['--snakefile', path.join(folder, 'workflow', 'Snakefile'), ...extra];
    return {
      query: query['query'],
      body: { command: ['snakemake', ...argv].join(' '), args: argv, workdir: folder },
      returncode: 0,
    };
  } catch (err) {
    return {
      query: query['query'],
      body: {},
      data: { stderr: String(err) },
      returncode: 1,
    };
  }
};

export async function builder_BuildAndRun(
  event: Event,
  query: Query,
  cmd_callback: (cmd: string) => void,
  stdout_callback: (cmd: string) => void,
  stderr_callback: (cmd: string) => void,
) {
  stdout_callback('Building workflow...');
  const data = await TryBuildV2Run(query);
  if (!data) {
    stderr_callback('Only v2 scenes are supported.');
    return UnsupportedBuild(query);
  }
  if (data['returncode'] !== 0) {
    stderr_callback('Error building workflow.');
    stderr_callback((data['data'] as Query)['stderr'] as string);
    return ErrorReturn(query.query as string, data);
  }

  // Execute the build in the working directory through the pty
  if ((data['body'] as Query)['command'] !== '') {
    stdout_callback('Running workflow...');
    cmd_callback('cd ' + (data['body'] as Query)['workdir']);

    // Query parameters
    const backend = (query['data'] as Query)['backend'] as string;
    const environment_variables = (query['data'] as Query)['environment_variables'] as string;

    // Convert environment variables string to a dictionary
    const envs = environment_variables
      .split(';')
      .reduce((acc: Record<string, string>, line: string) => {
        const [key, value] = line.split('=');
        if (key && value) {
          acc[key] = value;
        }
        return acc;
      }, {});

    // Run the workflow
    switch (backend) {
      case 'builtin': {
        const body = data['body'] as Query;
        try {
          const run = await RunV2Snakemake(
            body['args'] as string[],
            body['workdir'] as string,
            envs,
            stdout_callback,
            stderr_callback,
          );
          if (run.code !== 0) {
            stderr_callback(run.stderr || 'Workflow failed.');
            data['returncode'] = run.code ?? 1;
          } else {
            stdout_callback('Workflow complete.');
          }
        } catch (err) {
          stderr_callback(String(err));
          data['returncode'] = 1;
        }
        break;
      }

      case 'system':
        stdout_callback('Running system command - switch to Terminal to monitor progress.');
        cmd_callback((data['body'] as Query)['command'] as string);
        stdout_callback('Workflow complete.');
        break;

      default:
        console.log('Unknown Snakemake backend requested: ' + backend);
    }
  } else {
    stdout_callback('No workflow command to run.');
  }

  if (data['returncode'] === undefined) data['returncode'] = 0;
  return data;
}

export async function builder_CleanBuildFolder(
  event: Event,
  query: Query,
  status_callback: (status: string) => void,
) {
  status_callback('Cleaning build folder...');
  const content = (query['data'] as Query)?.['content'] as Query | undefined;
  const folder = content?.['path'] as string | undefined;
  if (folder) fs.rmSync(folder, { recursive: true, force: true });
  status_callback('Build folder cleaned.');
  return { query: query['query'], body: {}, returncode: 0 };
}

export async function builder_OpenResultsFolder(event: Event, workdir: string) {
  shell.showItemInFolder(workdir);
  return { query: 'builder/open-results-folder', body: 'OK', returncode: 0 };
}

export async function builder_CreateFolder(event: Event, folder: string) {
  fs.mkdirSync(folder, { recursive: true });
  return { query: 'builder/create-folder', body: 'OK', returncode: 0 };
}

///////////////////////////////////////////////////////////////////////////////
// New Module query handlers
///////////////////////////////////////////////////////////////////////////////

export async function newmodule_Build(event: Event, moduleState: INewModuleState) {
  console.log('Received NewModule Build request');
  const config = moduleState.config;
  console.log('Config: ' + JSON.stringify(config, null, 2));
  try {
    const response = await Build({
      config: config,
      build_settings: moduleState.build,
    });
    return {
      query: 'newmodule/build',
      body: {
        folder: response.folder,
        zip: response.zip,
      },
      returncode: response.returncode,
    };
  } catch (err) {
    return ErrorReturn('newmodule/build', err as Query);
  }
}

export async function newmodule_Load(event: Event, query: Query) {
  try {
    return await LoadModule(event, query);
  } catch (err) {
    return ErrorReturn(query['query'] as string, err as Query);
  }
}

export async function newmodule_CondaSearch(event: Event, query: Query) {
  console.log('Received CondaSearch request');
  try {
    return await CondaSearch(event, query);
  } catch (err) {
    return ErrorReturn('newmodule/conda-search', err as Query);
  }
}

export async function newmodule_OpenModuleFolder(event: Event, folder: string) {
  shell.showItemInFolder(folder);
  return { query: 'newmodule/open-module-folder', body: 'OK', returncode: 0 };
}

///////////////////////////////////////////////////////////////////////////////
// Settings query handlers
///////////////////////////////////////////////////////////////////////////////

export async function settings_StoreReadConfig(event: Event) {
  // Set up electron-store (persistent local configuration)
  const store = await loadStore();
  const config = store.get('config');
  return config;
}

export async function settings_StoreWriteConfig(event: Event, data: Query) {
  // Set up electron-store (persistent local configuration)
  const store = await loadStore();
  store.set('config', data);
  return store.get('config');
}

export async function settings_GithubGetRepoStatus(
  event: Event,
  query: Query,
  stderr_callback: (cmd: string) => void,
) {
  const data = query['data'] as Query;
  const core = await Core();
  const body = await core.getRepoStatus(String(data.repo), String(data.branch ?? 'main'));
  return { query: query['query'], body, returncode: 0 };
}

export async function settings_GithubGetUntrackedFiles(
  event: Event,
  query: Query,
  stderr_callback: (cmd: string) => void,
) {
  const data = query['data'] as Query;
  const core = await Core();
  const body = await core.getUntrackedFiles(String(data.repo));
  return { query: query['query'], body, returncode: 0 };
}

export async function settings_GithubGetTrackedFileChanges(
  event: Event,
  query: Query,
  stderr_callback: (cmd: string) => void,
) {
  const data = query['data'] as Query;
  const core = await Core();
  const body = await core.getTrackedFileChanges(String(data.repo));
  return { query: query['query'], body, returncode: 0 };
}

export async function settings_GithubPull(
  event: Event,
  query: Query,
  stderr_callback: (cmd: string) => void,
) {
  const data = query['data'] as Query;
  const core = await Core();
  const body = await core.pull(String(data.repo), String(data.branch ?? 'main'));
  return { query: query['query'], body, returncode: 0 };
}

export async function settings_GithubPush(
  event: Event,
  query: Query,
  stderr_callback: (cmd: string) => void,
) {
  const data = query['data'] as Query;
  const core = await Core();
  const body = await core.push(String(data.repo), String(data.branch ?? 'main'));
  return { query: query['query'], body, returncode: 0 };
}

export async function settings_GithubStageFiles(
  event: Event,
  query: Query,
  stderr_callback: (cmd: string) => void,
) {
  const data = query['data'] as Query;
  const core = await Core();
  const body = await core.stageFiles(String(data.repo), data.files as string[]);
  return { query: query['query'], body, returncode: 0 };
}

export async function settings_GithubUnstageFiles(
  event: Event,
  query: Query,
  stderr_callback: (cmd: string) => void,
) {
  const data = query['data'] as Query;
  const core = await Core();
  const body = await core.unstageFiles(String(data.repo), data.files as string[]);
  return { query: query['query'], body, returncode: 0 };
}

export async function settings_GithubCommit(
  event: Event,
  query: Query,
  stderr_callback: (cmd: string) => void,
) {
  const data = query['data'] as Query;
  const core = await Core();
  const body = await core.commitStaged(
    String(data.repo),
    String(data.message),
    data.author ? String(data.author) : undefined,
    data.email ? String(data.email) : undefined,
  );
  return { query: query['query'], body, returncode: 0 };
}

export async function settings_GithubClone(
  event: Event,
  query: Query,
  stderr_callback: (cmd: string) => void,
) {
  const data = query['data'] as Query;
  const core = await Core();
  const url = String(data.url);
  let target = String(data.path);
  if (data.createfolder !== false) {
    const name =
      url
        .split('/')
        .pop()
        ?.replace(/\.git$/, '') ?? 'repository';
    target = path.join(target, name);
  }
  const body = await core.clone(url, target);
  return { query: query['query'], body, returncode: 0 };
}
export async function settings_GithubCommitAllChanges(
  event: Event,
  query: Query,
  stderr_callback: (cmd: string) => void,
) {
  const data = query['data'] as Query;
  const core = await Core();
  const body = await core.commitAllChanges(
    String(data.repo),
    String(data.message),
    data.author ? String(data.author) : undefined,
    data.email ? String(data.email) : undefined,
  );
  return { query: query['query'], body, returncode: 0 };
}

export async function runtime_Status() {
  return { query: 'runtime/status', body: runtimeStatus(), returncode: 0 };
}

export async function runtime_Ensure(status_callback: (line: string) => void) {
  try {
    const body = await ensureRuntime(status_callback);
    return { query: 'runtime/ensure', body, returncode: 0 };
  } catch (err) {
    status_callback(String(err));
    return { query: 'runtime/ensure', body: { error: String(err) }, returncode: 1 };
  }
}

export async function runtime_Cancel() {
  const cancelled = cancelRuntimeWork();
  return { query: 'runtime/cancel', body: { cancelled }, returncode: 0 };
}
