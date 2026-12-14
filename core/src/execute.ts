import { spawn } from "node:child_process";
import type { ChildProcessWithoutNullStreams } from "node:child_process";

import { GrapevneError } from "./errors.js";

export interface SnakemakeOptions {
  executable?: string;
  cwd?: string;
  env?: NodeJS.ProcessEnv;
  onStdout?: (line: string) => void;
  onStderr?: (line: string) => void;
  timeoutMs?: number;
}

export interface RunResult {
  code: number | null;
  signal: NodeJS.Signals | null;
  stdout: string;
  stderr: string;
}

export interface SnakemakeInfo {
  version: string;
  major: number;
  executable: string;
}

export interface RunHandle {
  child: ChildProcessWithoutNullStreams;
  done: Promise<RunResult>;
  cancel: () => void;
}

function executable(options: SnakemakeOptions): string {
  return options.executable ?? "snakemake";
}

export function spawnSnakemake(args: string[], options: SnakemakeOptions = {}): RunHandle {
  const env = { ...process.env, ...options.env };
  if (process.platform === "win32") {
    const pathValue = options.env?.PATH ?? options.env?.Path ?? env.PATH ?? env.Path;
    delete env.Path;
    delete env.PATH;
    if (pathValue !== undefined) env.PATH = pathValue;
  }
  const child = spawn(executable(options), args, {
    cwd: options.cwd,
    env,
    shell: false,
    stdio: ["ignore", "pipe", "pipe"],
  }) as unknown as ChildProcessWithoutNullStreams;

  let stdout = "";
  let stderr = "";
  let timer: NodeJS.Timeout | undefined;

  const done = new Promise<RunResult>((resolve) => {
    child.stdout.on("data", (chunk: Buffer | string) => {
      const text = String(chunk);
      stdout += text;
      if (options.onStdout) {
        for (const line of text.split(/\r?\n/)) if (line) options.onStdout(line);
      }
    });
    child.stderr.on("data", (chunk: Buffer | string) => {
      const text = String(chunk);
      stderr += text;
      if (options.onStderr) {
        for (const line of text.split(/\r?\n/)) if (line) options.onStderr(line);
      }
    });
    child.on("close", (code, signal) => {
      if (timer) clearTimeout(timer);
      resolve({ code, signal, stdout, stderr });
    });
    child.on("error", (error) => {
      if (timer) clearTimeout(timer);
      resolve({ code: null, signal: null, stdout, stderr: `${stderr}${String(error)}` });
    });
  });

  if (options.timeoutMs && options.timeoutMs > 0) {
    timer = setTimeout(() => {
      child.kill("SIGTERM");
    }, options.timeoutMs);
  }

  return {
    child,
    done,
    cancel: () => child.kill("SIGTERM"),
  };
}

export async function runSnakemake(
  args: string[],
  options: SnakemakeOptions = {},
): Promise<RunResult> {
  return spawnSnakemake(args, options).done;
}

export async function probeSnakemake(options: SnakemakeOptions = {}): Promise<SnakemakeInfo> {
  const result = await runSnakemake(["--version"], options);
  if (result.code !== 0) {
    throw new GrapevneError(`Unable to probe snakemake: ${result.stderr || result.stdout}`, {
      code: "ADAPTER_UNAVAILABLE",
      detail: result,
    });
  }
  const match = result.stdout.match(/(\d+)\.(\d+)\.(\d+)/);
  if (!match) {
    throw new GrapevneError(`Unable to parse snakemake version: ${result.stdout}`, {
      code: "ADAPTER_UNAVAILABLE",
    });
  }
  return {
    version: match[0],
    major: Number(match[1]),
    executable: executable(options),
  };
}

export async function lintSnakefile(
  snakefile: string,
  options: SnakemakeOptions = {},
): Promise<RunResult> {
  return runSnakemake(["--snakefile", snakefile, "--lint", "json"], options);
}

export async function dagSnakefile(
  snakefile: string,
  options: SnakemakeOptions = {},
): Promise<Record<string, unknown>> {
  const result = await runSnakemake(["--snakefile", snakefile, "--d3dag"], options);
  if (result.code !== 0) {
    throw new GrapevneError(`snakemake --d3dag failed: ${result.stderr}`, {
      code: "EXECUTION_FAILED",
      detail: result,
    });
  }
  const lines = result.stdout
    .split("\n")
    .filter((line) => line !== "True" && line !== "False" && line.trim() !== "");
  try {
    return JSON.parse(lines.join("\n")) as Record<string, unknown>;
  } catch (error) {
    throw new GrapevneError(`Invalid DAG JSON: ${String(error)}`, {
      code: "EXECUTION_FAILED",
      detail: result,
    });
  }
}

export async function listTargets(
  snakefile: string,
  options: SnakemakeOptions = {},
): Promise<string[]> {
  const result = await runSnakemake(["--snakefile", snakefile, "--list"], options);
  if (result.code !== 0) {
    throw new GrapevneError(`snakemake --list failed: ${result.stderr}`, {
      code: "EXECUTION_FAILED",
      detail: result,
    });
  }
  return result.stdout
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

export async function deleteAllOutput(
  snakefile: string,
  options: SnakemakeOptions = {},
): Promise<RunResult> {
  return runSnakemake(["--snakefile", snakefile, "--delete-all-output"], options);
}
