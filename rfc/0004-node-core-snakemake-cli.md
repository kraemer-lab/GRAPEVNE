# RFC-0004 — Node-first core and Snakemake CLI execution

- **Status:** Accepted (2026-12-10)
- **Date:** 2026-12-10
- **Decision:** ADR-0007 (supersedes ADR-0001)
- **Related:** [`0001-contract-v2.md`](0001-contract-v2.md),
  [`0002-module-repository-v2.md`](0002-module-repository-v2.md),
  [`0003-core-cli-service.md`](0003-core-cli-service.md) (superseded),
  [`../MIGRATION_PATH.md`](../MIGRATION_PATH.md)

## 1. Summary

Move the application core to TypeScript/Node. Keep Python only as the
**execution runtime** for Snakemake and conda. Invoke Snakemake through its CLI;
do not import it, freeze it with PyInstaller, or ship a Python application
dispatcher.

## 2. Goals

- Remove PyInstaller and the `pyrunner` shim from the shipped app.
- Port graph/build/validate/repository/Git logic to TypeScript.
- Shell out to `snakemake` with argv arrays and streamed output.
- Keep local Build & Run in scope.
- Pin one Snakemake runtime per release (ADR-0010); no v7/v8 fallback.
- Leave a smaller, testable Python footprint: Miniforge/Snakemake/conda only.

## 3. Non-goals

- Reimplementing Snakemake or conda.
- Removing Python from the machine if workflows need conda.
- Keeping the Python `core/` as a shipped component.
- A hosted/server product.

## 4. Target layout

```text
core/                          # TypeScript/Node package (target)
├── package.json
├── src/
│   ├── schema/                # JSON Schema loading/validation
│   ├── model/                 # graph, ports, optionality, links
│   ├── build/                 # graph -> Snakefile/config
│   ├── repositories/           # manifest, cache, lockfile
│   ├── git/                   # Node git adapter
│   ├── execute/               # Snakemake CLI adapter, runs/events
│   └── migrate/               # v1 conversion
└── test/
schema/                        # canonical v2 JSON Schemas
apps/desktop/                  # Electron main/preload (target rename of electron-app)
apps/ui/                       # React UI (target rename of nodemapper)
runtime/                       # provisioning scripts for Miniforge/Snakemake
```

Names are provisional. The initial TypeScript core is in place; the legacy
Python `builder`/`runner` remain until port parity.

## 5. Core responsibilities

| Area | TypeScript implementation |
| --- | --- |
| Contract | Load `schema/*.schema.json`; validate with `ajv` |
| Graph model | Nodes, ports, optionality, groups, connectors |
| Build | Graph → `config.yaml` + `Snakefile`; module copy/package |
| Repositories | `grapevne.repo.yaml`, `module.yaml`, local/GitHub refs |
| Lockfile | Resolve/pin commits and hashes |
| Git | `simple-git` or argv `git`; status/pull/push/stage/commit/clone |
| Validation | Schema + graph + adapter checks |
| Execution | Spawn `snakemake` CLI; stream stdout/stderr; cancel |
| Migration | v1 module/scene/repo conversion |

## 6. Snakemake CLI adapter

The adapter owns all Snakemake interaction:

```ts
interface ExecutionAdapter {
  probe(): Promise<{ version: string; major: number; capabilities: string[] }>;
  lint(snakefile: string, cwd: string): Promise<LintResult>;
  dag(snakefile: string, cwd: string): Promise<DagResult>;
  listTargets(snakefile: string, cwd: string): Promise<string[]>;
  deleteAllOutput(snakefile: string, cwd: string): Promise<Result>;
  run(request: RunRequest): RunHandle;
  cancel(runId: string): void;
}
```

Rules:

- **No shell strings.** Use `spawn("snakemake", argv, { shell: false, cwd, env })`.
- Use the pinned execution runtime's `snakemake` executable. Exported workflows
  bootstrap the same version with conda/mamba.
- Probe with `snakemake --version`; require the pinned version (currently
  9.27.2); reject mismatches. v7/v8 are unsupported.
- Set `PATH` to include the runtime/conda bin; pass user environment variables
  explicitly.
- Parse CLI output only at the adapter boundary. Keep raw logs for diagnostics.
- Cancel with a process signal; surface a structured cancelled result.
- Lint/DAG are optional features: if retained, call `--lint json`/`--d3dag`;
  otherwise remove the corresponding UI paths.

## 7. Python footprint

Python remains only for execution:

- bundled Miniforge/micromamba/pixi runtime,
- Snakemake and its storage/executor plugins,
- workflow conda environments.

It is **not** imported by the app, not frozen into a sidecar, and not used for
build/validate/repository/Git logic.

The generated workflow may still contain a small helper if required for legacy
modules; the v2 format should remove the `grapevne` helper and runtime install.

## 8. Migration phases

### Phase A — Golden fixtures and TS skeleton

1. Capture current builder output (flat, multi-port, hierarchical, alerts) as
   golden fixtures from the Python `builder`.
2. Create the `core/` TypeScript package with schema loading/validation.
3. Port the Python `core/` validation tests to TS.
4. Keep the application core in TypeScript; do not add Python app logic.

### Phase B — Port build/model

1. Port `Model`, `Module`, connectors, namespace/port resolution, parameter
   links and hierarchical expansion.
2. Port config/Snakefile serialisation and module packaging.
3. Run goldens against the Python output; resolve differences explicitly.
4. Add v1 conversion in TS.

### Phase C — Replace Python integrations

1. Replace GitPython with Node Git.
2. Replace `runner` build/lint/DAG/tokenize with Snakemake CLI calls or remove
   unused features.
3. Replace `builderAPI`/`runnerAPI` handlers with TS core calls.
4. Remove `pyrunner` from Electron main and `build_deps.sh`.

### Phase D — Remove the Python app footprint

1. Remove `builder/`, `runner/`, `electron-app/src/pyrunner/` and the Python
   `core/` from the shipped app.
2. Keep the `legacy-pre-reset` tag for reference.
3. Update packaging to ship only the execution runtime (Miniforge/Snakemake).
4. Confirm no Python application imports remain.

### Phase E — Execution parity

1. Pinned Snakemake CLI adapter and validation gate (ADR-0010).
2. Cancellation/streaming tests.
3. Multi-OS packaging/signing.

## 9. Verification

| Layer | Tests |
| --- | --- |
| Contract | TS schema validation fixtures |
| Build | Golden Snakefile/config against Python output |
| Repositories | v2 manifest/module discovery and lockfile |
| Git | Node Git status/stage/commit/pull/push fixtures |
| Execution | Fake `snakemake` executable for argv/env/cancel tests; real pinned-version parity |
| UI | Existing Jest/React tests after handler swap |
| Packaging | App without PyInstaller; runtime discovered; no Python imports |

## 10. Acceptance criteria

- [ ] The app builds and validates a v2 workflow without any Python process.
- [ ] `builder`, `runner`, `pyrunner` and Python `core/` are not in the shipped
      app or its build scripts.
- [ ] Local Build & Run works by spawning `snakemake` from the execution runtime.
- [ ] Pinned Snakemake version verified; v7/v8 unsupported.
- [ ] Golden build output matches the Python reference or differences are
      documented.
- [ ] Git operations work through Node without GitPython.
- [ ] No shell interpolation for Snakemake/Git commands.
- [ ] Miniforge/Snakemake remains the only Python dependency.

## 11. Open questions

1. Package manager/layout: root workspace vs standalone `core/` package.
2. Execution runtime: bundled Miniforge vs `pixi` vs user-provided Snakemake.
3. Keep lint/DAG/tokenize features, or remove them?
4. When to delete the Python reference (`reference/`) and old tags.
5. How much legacy `grapevne` helper support generated workflows need.
