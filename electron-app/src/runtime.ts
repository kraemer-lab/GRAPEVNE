import { ChildProcess, spawn } from 'node:child_process';
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';

import { app } from 'electron';

export const RUNTIME_VERSION = '1';
const SNAKEMAKE_SPEC = 'snakemake=9.27.2';
const PYTHON_SPEC = 'python=3.13';

export interface RuntimeInfo {
  ready: boolean;
  root: string;
  env: string;
  snakemake: string;
  version?: string;
}

export interface RuntimePaths {
  root: string;
  bin: string;
  mambaRoot: string;
  env: string;
  condaRoot: string;
  shims: string;
  marker: string;
}

const executableSuffix = process.platform === 'win32' ? '.exe' : '';

export const runtimePaths = (): RuntimePaths => {
  const root = join(app.getPath('userData'), 'runtime');
  return {
    root,
    bin: join(root, 'bin'),
    mambaRoot: join(root, 'mamba-root'),
    env: join(root, 'envs', 'gvne'),
    condaRoot: join(root, 'conda-root'),
    shims: join(root, 'shims'),
    marker: join(root, 'runtime.json'),
  };
};

export const bundledMicromamba = (): string => {
  const filename = `micromamba${executableSuffix}`;
  return app.isPackaged
    ? join(process.resourcesPath, 'micromamba', filename)
    : join(__dirname, '..', 'resources', 'micromamba', filename);
};

export const snakemakeExecutable = (paths = runtimePaths()): string =>
  process.platform === 'win32'
    ? join(paths.env, 'Scripts', 'snakemake.exe')
    : join(paths.env, 'bin', 'snakemake');

export const runtimeStatus = (): RuntimeInfo => {
  const paths = runtimePaths();
  const snakemake = snakemakeExecutable(paths);
  let version: string | undefined;
  try {
    const marker = JSON.parse(readFileSync(paths.marker, 'utf8')) as Record<string, unknown>;
    if (marker.version !== RUNTIME_VERSION) {
      return { ready: false, root: paths.root, env: paths.env, snakemake };
    }
    version = typeof marker.snakemake === 'string' ? marker.snakemake : undefined;
  } catch {
    return { ready: false, root: paths.root, env: paths.env, snakemake };
  }
  const condaShim =
    process.platform === 'win32' ? join(paths.shims, 'conda.bat') : join(paths.shims, 'conda');
  const activate =
    process.platform === 'win32'
      ? join(paths.condaRoot, 'Scripts', 'activate.bat')
      : join(paths.condaRoot, 'bin', 'activate');
  return {
    ready:
      existsSync(paths.bin) &&
      existsSync(join(paths.bin, `micromamba${executableSuffix}`)) &&
      existsSync(paths.env) &&
      existsSync(snakemake) &&
      existsSync(join(paths.shims, 'conda_shim.py')) &&
      existsSync(condaShim) &&
      existsSync(activate),
    root: paths.root,
    env: paths.env,
    snakemake,
    version,
  };
};

const condaShim = String.raw`#!/usr/bin/env python3
import json
import os
import subprocess
import sys

micromamba = os.environ["GRAPEVNE_MICROMAMBA"]
root = os.environ["MAMBA_ROOT_PREFIX"]
conda_root = os.environ["GRAPEVNE_CONDA_ROOT"]
env = dict(os.environ)
env["MAMBA_ROOT_PREFIX"] = root

args = sys.argv[1:]
if args == ["--version"]:
    print("conda 25.9.0")
    raise SystemExit(0)
if args[:2] == ["info", "--json"]:
    data = json.loads(
        subprocess.check_output([micromamba, "info", "--json"], env=env, text=True)
    )
    data.update(
        {
            "conda_prefix": conda_root,
            "root_prefix": conda_root,
            "conda_version": "25.9.0",
            "envs_dirs": data.get("envs directories", [os.path.join(conda_root, "envs")]),
            "pkgs_dirs": data.get("package cache", [os.path.join(conda_root, "pkgs")]),
        }
    )
    print(json.dumps(data))
    raise SystemExit(0)
if args and args[0] == "config" and "--get" in args and "channel_priority" in args:
    print(json.dumps({"get": {"channel_priority": "strict"}}))
    raise SystemExit(0)
if args[:2] == ["env", "create"]:
    args = [arg for arg in args if arg != "--no-default-packages"]
os.execv(micromamba, [micromamba, *args])
`;

const condaUnix = String.raw`#!/bin/sh
exec "$GRAPEVNE_RUNTIME_PYTHON" "$(dirname "$0")/conda_shim.py" "$@"
`;

const activateUnix = String.raw`#!/bin/sh
eval "$({{MAMBA}} shell hook -s bash)"
micromamba activate "$1"
`.replace('{{MAMBA}}', '${GRAPEVNE_MICROMAMBA:?}');

const condaWindows = String.raw`@echo off
"%GRAPEVNE_RUNTIME_PYTHON%" "%~dp0conda_shim.py" %*
`;

const activateWindows = String.raw`@echo off
set "CONDA_PREFIX=%~1"
set "PATH=%~1;%~1\Library\bin;%~1\Scripts;%~1\bin;%PATH%"
`;

const writeRuntimeFiles = (paths: RuntimePaths, micromamba: string): void => {
  mkdirSync(paths.bin, { recursive: true });
  mkdirSync(paths.shims, { recursive: true });
  mkdirSync(paths.mambaRoot, { recursive: true });
  mkdirSync(paths.condaRoot, { recursive: true });

  const runtimeMamba = join(paths.bin, `micromamba${executableSuffix}`);
  if (!existsSync(runtimeMamba) || statSync(runtimeMamba).size !== statSync(micromamba).size) {
    copyFileSync(micromamba, runtimeMamba);
    if (process.platform !== 'win32') chmodSync(runtimeMamba, 0o755);
  }

  writeFileSync(join(paths.shims, 'conda_shim.py'), condaShim);
  if (process.platform === 'win32') {
    writeFileSync(join(paths.shims, 'conda.bat'), condaWindows);
    mkdirSync(join(paths.condaRoot, 'Scripts'), { recursive: true });
    writeFileSync(join(paths.condaRoot, 'Scripts', 'activate.bat'), activateWindows);
  } else {
    writeFileSync(join(paths.shims, 'conda'), condaUnix);
    chmodSync(join(paths.shims, 'conda'), 0o755);
    mkdirSync(join(paths.condaRoot, 'bin'), { recursive: true });
    writeFileSync(join(paths.condaRoot, 'bin', 'activate'), activateUnix);
    chmodSync(join(paths.condaRoot, 'bin', 'activate'), 0o755);
  }
};

let activeChild: ChildProcess | null = null;

export const cancelRuntimeWork = (): boolean => {
  if (!activeChild) return false;
  activeChild.kill('SIGTERM');
  return true;
};

const runProcess = (
  command: string,
  args: string[],
  env: NodeJS.ProcessEnv,
  onLog: (line: string) => void,
): Promise<void> =>
  new Promise((resolve, reject) => {
    const child = spawn(command, args, { env, shell: false });
    activeChild = child;
    const emit = (chunk: Buffer) => {
      for (const line of String(chunk).split(/\r?\n/)) {
        if (line) onLog(line);
      }
    };
    child.stdout.on('data', emit);
    child.stderr.on('data', emit);
    child.on('error', (error) => {
      activeChild = null;
      reject(error);
    });
    child.on('close', (code) => {
      activeChild = null;
      if (code === 0) resolve();
      else reject(new Error(`${command} exited with code ${code ?? 'cancelled'}`));
    });
  });

const cleanProcessEnvironment = (): NodeJS.ProcessEnv => {
  const env = { ...process.env };
  for (const key of [
    'CONDA_PREFIX',
    'CONDA_DEFAULT_ENV',
    'CONDA_SHLVL',
    'CONDA_EXE',
    'CONDA_PYTHON_EXE',
    'PYTHONHOME',
    '_CE_CONDA',
    '_CE_M',
  ]) {
    delete env[key];
  }
  return env;
};

let ensurePromise: Promise<RuntimeInfo> | null = null;

export const ensureRuntime = (onLog: (line: string) => void): Promise<RuntimeInfo> => {
  const current = runtimeStatus();
  if (current.ready) {
    // Shims are cheap to regenerate and may have changed between app versions
    // without requiring a full environment rebuild.
    const source = bundledMicromamba();
    if (existsSync(source)) writeRuntimeFiles(runtimePaths(), source);
    return Promise.resolve(current);
  }
  if (ensurePromise) return ensurePromise;

  ensurePromise = (async () => {
    const paths = runtimePaths();
    const source = bundledMicromamba();
    if (!existsSync(source)) {
      throw new Error(`Bundled micromamba not found: ${source}`);
    }
    onLog('Preparing the GRAPEVNE workflow runtime (first run only)...');
    writeRuntimeFiles(paths, source);

    const env = {
      ...cleanProcessEnvironment(),
      MAMBA_ROOT_PREFIX: paths.mambaRoot,
      GRAPEVNE_MICROMAMBA: join(paths.bin, `micromamba${executableSuffix}`),
      GRAPEVNE_CONDA_ROOT: paths.condaRoot,
      GRAPEVNE_RUNTIME_PYTHON:
        process.platform === 'win32'
          ? join(paths.env, 'python.exe')
          : join(paths.env, 'bin', 'python'),
    };

    let upgrade = false;
    try {
      const marker = JSON.parse(readFileSync(paths.marker, 'utf8')) as Record<string, unknown>;
      upgrade = marker.version !== RUNTIME_VERSION;
    } catch {
      // No marker yet: keep a valid existing environment and write the marker below.
    }

    const mamba = join(paths.bin, `micromamba${executableSuffix}`);
    if (upgrade || !existsSync(snakemakeExecutable(paths))) {
      onLog('Creating the Snakemake v9 environment (this can take a few minutes)...');
      rmSync(paths.env, { recursive: true, force: true });
      try {
        await runProcess(
          mamba,
          [
            'create',
            '-y',
            '-p',
            paths.env,
            '-c',
            'conda-forge',
            '-c',
            'bioconda',
            '--override-channels',
            '--strict-channel-priority',
            PYTHON_SPEC,
            SNAKEMAKE_SPEC,
          ],
          env,
          onLog,
        );
      } catch (error) {
        rmSync(paths.env, { recursive: true, force: true });
        throw error;
      }
    }

    let version = 'unknown';
    try {
      version = await new Promise<string>((resolve, reject) => {
        const child = spawn(snakemakeExecutable(paths), ['--version'], {
          env,
          shell: false,
        });
        let output = '';
        child.stdout.on('data', (chunk) => (output += String(chunk)));
        child.stderr.on('data', (chunk) => (output += String(chunk)));
        child.on('error', reject);
        child.on('close', (code) => {
          if (code === 0) resolve(output.trim());
          else reject(new Error(`snakemake --version exited with code ${code}`));
        });
      });
    } catch {
      version = 'unknown';
    }

    writeFileSync(
      paths.marker,
      `${JSON.stringify(
        {
          version: RUNTIME_VERSION,
          snakemake: version,
          python: PYTHON_SPEC,
          created: new Date().toISOString(),
        },
        null,
        2,
      )}\n`,
    );
    onLog(`Workflow runtime ready (Snakemake ${version}).`);
    return runtimeStatus();
  })().finally(() => {
    ensurePromise = null;
  });

  return ensurePromise;
};

export const runtimeEnvironment = (paths = runtimePaths()): NodeJS.ProcessEnv => {
  const pathVar = 'PATH';
  const envPath =
    process.platform === 'win32'
      ? [paths.shims, join(paths.env, 'Scripts'), join(paths.env, 'Library', 'bin'), paths.env]
      : [paths.shims, join(paths.env, 'bin')];
  const existing = process.env.PATH ?? process.env.Path ?? '';
  const base = cleanProcessEnvironment();
  delete base.Path;
  delete base.PATH;
  return {
    ...base,
    MAMBA_ROOT_PREFIX: paths.mambaRoot,
    GRAPEVNE_MICROMAMBA: join(paths.bin, `micromamba${executableSuffix}`),
    GRAPEVNE_CONDA_ROOT: paths.condaRoot,
    GRAPEVNE_RUNTIME_PYTHON:
      process.platform === 'win32'
        ? join(paths.env, 'python.exe')
        : join(paths.env, 'bin', 'python'),
    [pathVar]: [...envPath, existing]
      .filter(Boolean)
      .join(process.platform === 'win32' ? ';' : ':'),
  };
};
