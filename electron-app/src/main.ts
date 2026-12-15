import { app, BrowserWindow, ipcMain, IpcMainInvokeEvent } from 'electron';
import * as pty from 'node-pty';
import * as os from 'node:os';
import path from 'path';
import * as handles from './handles';

type Event = IpcMainInvokeEvent;
type Query = Record<string, unknown>;

let ptyProcess: pty.IPty | null = null;
let ptyDataSubscription: { dispose: () => void } | null = null;
let ptyExitSubscription: { dispose: () => void } | null = null;
let ptyExitPromise: Promise<void> | null = null;
let resolvePtyExit: (() => void) | null = null;
let allowQuit = false;
let quitWaitStarted = false;
const QUIT_PTY_TIMEOUT_MS = 2000;

const liveWindow = (): BrowserWindow | null =>
  BrowserWindow.getAllWindows().find((window) => !window.isDestroyed()) ?? null;

const disposePtyDataSubscription = () => {
  if (!ptyDataSubscription) return;
  try {
    ptyDataSubscription.dispose();
  } catch (err) {
    console.warn('Ignoring error disposing pty listener:', err);
  }
  ptyDataSubscription = null;
};

const handlePtyExit = () => {
  disposePtyDataSubscription();
  if (ptyExitSubscription) {
    ptyExitSubscription.dispose();
    ptyExitSubscription = null;
  }
  ptyProcess = null;
  if (resolvePtyExit) {
    const resolve = resolvePtyExit;
    resolvePtyExit = null;
    ptyExitPromise = null;
    resolve();
  }
};

const stopPty = (): Promise<void> => {
  disposePtyDataSubscription();
  if (!ptyProcess) return Promise.resolve();
  const exitPromise = ptyExitPromise ?? Promise.resolve();
  try {
    ptyProcess.kill();
  } catch (err) {
    console.warn('Ignoring error when killing pty:', err);
  }
  return exitPromise;
};

const ensurePty = (): pty.IPty => {
  if (ptyProcess) return ptyProcess;
  const isWindows = os.platform() === 'win32';
  const shell = isWindows ? 'powershell.exe' : '/bin/sh';
  const args = isWindows ? ['-NoLogo', '-NoProfile'] : [];
  ptyProcess = pty.spawn(shell, args, {
    name: 'xterm-color',
    cols: 80,
    rows: 24,
    cwd: app.getPath('home'),
    env: {
      ...process.env,
      GRAPEVNE_TERMINAL: '1',
    },
  });
  ptyExitPromise = new Promise<void>((resolve) => {
    resolvePtyExit = resolve;
  });
  ptyDataSubscription = ptyProcess.onData((data) => {
    const win = liveWindow();
    if (win) win.webContents.send('terminal/receive-data', data.replace(/\r?\n/g, '\r\n'));
  });
  ptyExitSubscription = ptyProcess.onExit(handlePtyExit);
  return ptyProcess;
};

// Create electon window
const createWindow = () => {
  const win = new BrowserWindow({
    width: 1024,
    height: 768,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
    show: false,
    icon: 'images/icon.png',
  });
  if (app.isPackaged) {
    win.webContents.session.webRequest.onHeadersReceived((details, callback) => {
      callback({
        responseHeaders: {
          ...details.responseHeaders,
          'Content-Security-Policy': [
            "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; worker-src 'self' blob:; connect-src 'self' https://raw.githubusercontent.com https://api.github.com https://codeload.github.com; object-src 'none'; base-uri 'self'; form-action 'none'",
          ],
        },
      });
    });
    win.loadFile('index.html'); //prod
  } else {
    win.loadURL('http://localhost:5001'); //dev
  }

  // Command line arguments
  const downloadpath = app.commandLine.getSwitchValue('downloadpath');
  if (downloadpath) {
    const ses = win.webContents.session;
    ses.on('will-download', (_event, item) => {
      // Set the save path, which bypasses the save dialog
      item.setSavePath(path.join(downloadpath, item.getFilename()));
    });
  }
  const fullscreen = app.commandLine.hasSwitch('fullscreen');
  if (fullscreen) win.maximize();
  else win.show();

  return win;
};

app.whenReady().then(() => {
  /////////////////////////
  // Create electron window
  /////////////////////////

  const win = createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });

  ////////////////////////
  // Setup pseudo terminal
  ////////////////////////

  const terminal_sendData = (data: string) => {
    if (!data) return;
    try {
      ensurePty().write(data);
    } catch (err) {
      console.warn('Ignoring terminal write error:', err);
    }
  };
  const clearline =
    os.platform() === 'win32'
      ? '\x1b' // ESC (Windows)
      : '\x15'; // CTRL+U (Linux, MacOS)
  const terminal_sendLine = (data: string) => {
    // Clear line before command and add newline at end of command
    terminal_sendData(clearline + data + '\r\n');
  };
  ipcMain.on('terminal/send-data', (event, data: string) => {
    terminal_sendData(data);
  });

  ipcMain.handle('terminal/start', () => {
    try {
      ensurePty();
      return { query: 'terminal/start', body: {}, returncode: 0 };
    } catch (err) {
      return { query: 'terminal/start', body: { msg: String(err) }, returncode: 1 };
    }
  });

  /////////////////////////////
  // Setup logging to front-end
  /////////////////////////////

  const sendLogData = (data: string) => {
    const current = liveWindow();
    if (current) current.webContents.send('builder/log-event', data.replace(/\r?\n/g, '\r\n'));
  };

  ////////////////////
  // Setup IPC handles
  ////////////////////

  const status_callback = (data: string) => sendLogData(data + '\r\n');
  const stdout_callback = (data: string) => sendLogData(data + '\r\n');
  const stderr_callback = (data: string) => sendLogData(data + '\r\n');

  // Runtime
  ipcMain.handle('runtime/status', () => handles.runtime_Status());
  ipcMain.handle('runtime/ensure', () =>
    handles.runtime_Ensure((line) => {
      status_callback(line);
      const current = liveWindow();
      if (current) current.webContents.send('runtime/progress', line);
    }),
  );
  ipcMain.handle('runtime/cancel', () => handles.runtime_Cancel());

  // Display
  ipcMain.handle('display/folderinfo', (event: Event, data: Query) =>
    handles.display_FolderInfo(event, data, stderr_callback),
  );
  ipcMain.handle('display/select-folder', (event: Event, path: string) =>
    handles.display_SelectFolder(event, path, win),
  );
  ipcMain.handle('display/select-file', (event: Event, path: string) =>
    handles.display_SelectFile(event, path, win),
  );

  // Builder
  ipcMain.handle('builder/get-remote-modules', handles.builder_GetRemoteModules);
  ipcMain.handle('builder/resolve-module-source', handles.builder_ResolveModuleSource);
  ipcMain.handle('builder/get-module-scene', handles.builder_GetModuleScene);
  ipcMain.handle('builder/save-module-scene', handles.builder_SaveModuleScene);
  ipcMain.handle('builder/fork-module', handles.builder_ForkModule);
  ipcMain.handle('builder/build-as-module', (event: Event, data: Query) =>
    handles.builder_BuildAsModule(event, data, stderr_callback),
  );
  ipcMain.handle('builder/build-as-workflow', (event: Event, data: Query) =>
    handles.builder_BuildAsWorkflow(event, data, stderr_callback),
  );
  ipcMain.handle('builder/build-and-run', (event: Event, data: Query) =>
    handles.builder_BuildAndRun(event, data, terminal_sendLine, stdout_callback, stderr_callback),
  );
  ipcMain.handle('builder/clean-build-folder', (event: Event, data: Query) =>
    handles.builder_CleanBuildFolder(event, data, status_callback),
  );
  ipcMain.handle('builder/open-results-folder', handles.builder_OpenResultsFolder);
  ipcMain.handle('builder/create-folder', (event: Event, folder: string) =>
    handles.builder_CreateFolder(event, folder),
  );

  // NewModule
  ipcMain.handle('newmodule/build', handles.newmodule_Build);
  ipcMain.handle('newmodule/load', handles.newmodule_Load);
  ipcMain.handle('newmodule/env-conda-search', handles.newmodule_CondaSearch);
  ipcMain.handle('newmodule/open-module-folder', handles.newmodule_OpenModuleFolder);

  // Settings
  ipcMain.handle('settings/store-read-config', (event: Event) =>
    handles.settings_StoreReadConfig(event),
  );
  ipcMain.handle('settings/store-write-config', (event: Event, data: Query) =>
    handles.settings_StoreWriteConfig(event, data),
  );
  ipcMain.handle('settings/github-get-repo-status', (event: Event, query: Query) =>
    handles.settings_GithubGetRepoStatus(event, query, stderr_callback),
  );
  ipcMain.handle('settings/github-get-untracked-files', (event: Event, query: Query) =>
    handles.settings_GithubGetUntrackedFiles(event, query, stderr_callback),
  );
  ipcMain.handle('settings/github-get-tracked-file-changes', (event: Event, query: Query) =>
    handles.settings_GithubGetTrackedFileChanges(event, query, stderr_callback),
  );
  ipcMain.handle('settings/github-pull', (event: Event, query: Query) =>
    handles.settings_GithubPull(event, query, stderr_callback),
  );
  ipcMain.handle('settings/github-push', (event: Event, query: Query) =>
    handles.settings_GithubPush(event, query, stderr_callback),
  );
  ipcMain.handle('settings/github-stage-files', (event: Event, query: Query) =>
    handles.settings_GithubStageFiles(event, query, stderr_callback),
  );
  ipcMain.handle('settings/github-unstage-files', (event: Event, query: Query) =>
    handles.settings_GithubUnstageFiles(event, query, stderr_callback),
  );
  ipcMain.handle('settings/github-commit', (event: Event, query: Query) =>
    handles.settings_GithubCommit(event, query, stderr_callback),
  );
  ipcMain.handle('settings/github-clone', (event: Event, query: Query) =>
    handles.settings_GithubClone(event, query, stderr_callback),
  );
  ipcMain.handle('settings/github-commit-all-changes', (event: Event, query: Query) =>
    handles.settings_GithubCommitAllChanges(event, query, stderr_callback),
  );
});

app.on('before-quit', (event) => {
  if (allowQuit) return;
  if (!ptyProcess) {
    allowQuit = true;
    return;
  }

  // node-pty's native exit watcher uses a thread-safe function. Killing the
  // shell and tearing down Electron in the same tick can race that watcher and
  // abort the process with a Napi::Error, so wait for the exit event first.
  event.preventDefault();
  if (quitWaitStarted) return;
  quitWaitStarted = true;

  const finishQuit = () => {
    if (allowQuit) return;
    allowQuit = true;
    app.quit();
  };
  const timeout = setTimeout(() => {
    console.warn('Timed out waiting for the terminal process to exit during quit');
    finishQuit();
  }, QUIT_PTY_TIMEOUT_MS);
  void stopPty().finally(() => {
    clearTimeout(timeout);
    finishQuit();
  });
});

app.on('will-quit', () => {
  // Clean up
});

app.on('window-all-closed', () => {
  // TODO: Terminal does not respond after first launch on Mac
  //if (process.platform !== "darwin") app.quit();
  app.quit();
});

/*process.on('uncaughtException', (err) => {
  console.error('uncaughtException (main):', err);
  process.exit(1);
});
process.on('unhandledRejection', (reason) => {
  console.error('unhandledRejection (main):', reason);
});*/
