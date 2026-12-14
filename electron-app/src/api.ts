type Event = unknown;
export type Query = Record<string, unknown>;

export type TerminalAPI = {
  start: () => Promise<Query>;
  sendData: (data: string) => void;
  receiveData: (callback: (event: Event, data: string) => void) => void;
};

export type DisplayAPI = {
  FolderInfo: (query: Query) => Promise<Query>;
  SelectFolder: (path: string) => Promise<string[]>;
  SelectFile: (path: string) => Promise<string[]>;
};

export type BuilderAPI = {
  BuildAsModule: (query: Query) => Promise<Query>;
  BuildAsWorkflow: (query: Query) => Promise<Query>;
  BuildAndRun: (query: Query) => Promise<Query>;
  CleanBuildFolder: (query: Query) => Promise<Query>;
  GetRemoteModules: (query: Query) => Promise<Query>;
  ResolveModuleSource: (query: Query) => Promise<Query>;
  GetModuleScene: (query: Query) => Promise<Query>;
  SaveModuleScene: (query: Query) => Promise<Query>;
  ForkModule: (query: Query) => Promise<Query>;
  OpenResultsFolder: (workdir: string) => Promise<Query>;
  logEvent: (callback: (event: Event, data: string) => void) => void;
  CreateFolder: (folder: string) => Promise<Query>;
};

export type NewModuleAPI = {
  Build: (query: Query) => Promise<Query>;
  Load: (query: Query) => Promise<Query>;
  CondaSearch: (query: Query) => Promise<Query>;
  OpenModuleFolder: (folder: string) => Promise<Query>;
};

export type RuntimeAPI = {
  Status: () => Promise<Query>;
  Ensure: () => Promise<Query>;
  Cancel: () => Promise<Query>;
  OnProgress: (callback: (line: string) => void) => void;
  OffProgress: () => void;
};

export type EnvAPI = {
  devRepo: string;
};

export type SettingsAPI = {
  StoreReadConfig: () => Promise<Query>;
  StoreWriteConfig: (query: Query) => Promise<Query>;
  GithubGetRepoStatus: (query: Query) => Promise<Query>;
  GithubGetUntrackedFiles: (query: Query) => Promise<Query>;
  GithubGetTrackedFileChanges: (query: Query) => Promise<Query>;
  GithubPull: (query: Query) => Promise<Query>;
  GithubPush: (query: Query) => Promise<Query>;
  GithubStageFiles: (query: Query) => Promise<Query>;
  GithubUnstageFiles: (query: Query) => Promise<Query>;
  GithubCommit: (query: Query) => Promise<Query>;
  GithubClone: (query: Query) => Promise<Query>;
  GithubCommitAllChanges: (query: Query) => Promise<Query>;
};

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
