import { contextBridge, ipcRenderer } from 'electron';
import {
  BuilderAPI,
  DisplayAPI,
  EnvAPI,
  NewModuleAPI,
  RuntimeAPI,
  SettingsAPI,
  TerminalAPI,
} from './api';

type Event = Electron.IpcRendererEvent;
type Query = Record<string, unknown>;

contextBridge.exposeInMainWorld('terminalAPI', {
  start: () => ipcRenderer.invoke('terminal/start'),
  sendData: (data: string) => ipcRenderer.send('terminal/send-data', data),
  receiveData: (callback: (event: Event, data: string) => void) => {
    ipcRenderer.removeAllListeners('terminal/receive-data');
    ipcRenderer.on('terminal/receive-data', callback);
  },
});

let runtimeProgressListener: ((event: Electron.IpcRendererEvent, line: string) => void) | undefined;

contextBridge.exposeInMainWorld('runtimeAPI', {
  Status: () => ipcRenderer.invoke('runtime/status'),
  Ensure: () => ipcRenderer.invoke('runtime/ensure'),
  Cancel: () => ipcRenderer.invoke('runtime/cancel'),
  OnProgress: (callback: (line: string) => void) => {
    if (runtimeProgressListener) {
      ipcRenderer.removeListener('runtime/progress', runtimeProgressListener);
    }
    runtimeProgressListener = (_event: Electron.IpcRendererEvent, line: string) => callback(line);
    ipcRenderer.on('runtime/progress', runtimeProgressListener);
  },
  OffProgress: () => {
    if (!runtimeProgressListener) return;
    ipcRenderer.removeListener('runtime/progress', runtimeProgressListener);
    runtimeProgressListener = undefined;
  },
});

contextBridge.exposeInMainWorld('envAPI', {
  devRepo: process.env.GRAPEVNE_DEV_REPO ?? '',
});

contextBridge.exposeInMainWorld('displayAPI', {
  FolderInfo: (query: Query) => ipcRenderer.invoke('display/folderinfo', query),
  SelectFolder: (path: string) => ipcRenderer.invoke('display/select-folder', path),
  SelectFile: (path: string) => ipcRenderer.invoke('display/select-file', path),
});

contextBridge.exposeInMainWorld('builderAPI', {
  BuildAsModule: (query: Query) => ipcRenderer.invoke('builder/build-as-module', query),
  BuildAsWorkflow: (query: Query) => ipcRenderer.invoke('builder/build-as-workflow', query),
  BuildAndRun: (query: Query) => ipcRenderer.invoke('builder/build-and-run', query),
  CleanBuildFolder: (query: Query) => ipcRenderer.invoke('builder/clean-build-folder', query),
  GetRemoteModules: (query: Query) => ipcRenderer.invoke('builder/get-remote-modules', query),
  ResolveModuleSource: (query: Query) => ipcRenderer.invoke('builder/resolve-module-source', query),
  GetModuleScene: (query: Query) => ipcRenderer.invoke('builder/get-module-scene', query),
  SaveModuleScene: (query: Query) => ipcRenderer.invoke('builder/save-module-scene', query),
  ForkModule: (query: Query) => ipcRenderer.invoke('builder/fork-module', query),
  OpenResultsFolder: (workdir: string) =>
    ipcRenderer.invoke('builder/open-results-folder', workdir),
  logEvent: (callback: (event: Event, data: string) => void) => {
    ipcRenderer.removeAllListeners('builder/log-event');
    ipcRenderer.on('builder/log-event', callback);
  },
  CreateFolder: (folder: string) => ipcRenderer.invoke('builder/create-folder', folder),
});

contextBridge.exposeInMainWorld('newmoduleAPI', {
  Build: (query: Query) => ipcRenderer.invoke('newmodule/build', query),
  Load: (query: Query) => ipcRenderer.invoke('newmodule/load', query),
  CondaSearch: (query: Query) => ipcRenderer.invoke('newmodule/env-conda-search', query),
  OpenModuleFolder: (folder: string) => ipcRenderer.invoke('newmodule/open-module-folder', folder),
});

contextBridge.exposeInMainWorld('settingsAPI', {
  StoreReadConfig: () => ipcRenderer.invoke('settings/store-read-config'),
  StoreWriteConfig: (query: Query) => ipcRenderer.invoke('settings/store-write-config', query),
  GithubGetRepoStatus: (query: Query) =>
    ipcRenderer.invoke('settings/github-get-repo-status', query),
  GithubGetUntrackedFiles: (query: Query) =>
    ipcRenderer.invoke('settings/github-get-untracked-files', query),
  GithubGetTrackedFileChanges: (query: Query) =>
    ipcRenderer.invoke('settings/github-get-tracked-file-changes', query),
  GithubPull: (query: Query) => ipcRenderer.invoke('settings/github-pull', query),
  GithubPush: (query: Query) => ipcRenderer.invoke('settings/github-push', query),
  GithubStageFiles: (query: Query) => ipcRenderer.invoke('settings/github-stage-files', query),
  GithubUnstageFiles: (query: Query) => ipcRenderer.invoke('settings/github-unstage-files', query),
  GithubCommit: (query: Query) => ipcRenderer.invoke('settings/github-commit', query),
  GithubClone: (query: Query) => ipcRenderer.invoke('settings/github-clone', query),
  GithubCommitAllChanges: (query: Query) =>
    ipcRenderer.invoke('settings/github-commit-all-changes', query),
});

declare global {
  interface Window {
    terminalAPI: TerminalAPI;
    displayAPI: DisplayAPI;
    builderAPI: BuilderAPI;
    newmoduleAPI: NewModuleAPI;
    settingsAPI: SettingsAPI;
    envAPI: EnvAPI;
    runtimeAPI: RuntimeAPI;
  }
}
