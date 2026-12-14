# RFC-0003 — Core, CLI and Service

> **Historical:** superseded by RFC-0004. The v8 fallback was never adopted;
> the current policy is one pinned Snakemake runtime (ADR-0010).

- **Status:** Superseded by RFC-0004 (2026-12-10)
- **Superseded by:** [`0004-node-core-snakemake-cli.md`](0004-node-core-snakemake-cli.md)
- **Date:** 2026-12-10
- **Decision record:** [`../MIGRATION_PATH.md`](../MIGRATION_PATH.md) §0
- **Related:** [`0001-contract-v2.md`](0001-contract-v2.md),
  [`0002-module-repository-v2.md`](0002-module-repository-v2.md)

## 1. Summary

Extract a headless Python core that owns the schema, module model, build,
validation, repository resolution and execution adapter. Expose it as a library
and CLI (`gvne`), and optionally as a long-lived JSON-RPC service for the
Electron UI. The UI becomes one client.

## 2. Goals

- Build/validate/run workflows without Electron.
- One implementation of the model/serializer/adapters.
- A typed, versioned boundary for the UI.
- Snakemake v9 target with v8 fallback behind one adapter.
- Clear migration away from one-shot PyInstaller queries.

## 3. Non-goals

- Rewriting the core in TypeScript.
- A hosted server or multi-user service.
- Replacing Snakemake.
- Supporting Snakemake v7.

## 4. Package layout

```text
schema/                      # JSON Schema sources; generated/ ignored
core/
├── pyproject.toml
└── src/grapevne_core/
    ├── model/               # nodes, ports, optionality, links
    ├── schema/              # schema loading/validation/generated bindings
    ├── repositories/        # manifest, cache, lockfile
    ├── build/               # graph -> Snakefile/config
    ├── validate/            # schema + graph + adapter validation
    ├── execute/             # ExecutionAdapter + run events
    │   ├── base.py
    │   ├── snakemake_v8.py
    │   └── snakemake_v9.py
    ├── migrate/             # v1 one-way conversion
    └── cli.py
apps/
├── desktop/                 # current electron-app
└── ui/                      # current nodemapper
tools/migrate-v1/            # thin wrapper around core.migrate
tests/
└── fixtures/                # flat, multi-port, hierarchical, v1/v2 repos
```

Names are provisional. Keep the current directories until the core/CLI parity
tests pass; then move/rename in a separate, mechanical PR.

## 5. Public Python API

```python
from grapevne_core import (
    load_repository,
    load_scene,
    validate_scene,
    build_workflow,
    run_workflow,
    lock_scene,
)
```

Example:

```python
repo = load_repository("kraemer-lab/vneyard", ref="main")
scene = load_scene("scene.json")
report = validate_scene(scene, repo)
result = build_workflow(scene, repo, output="build/")
run = run_workflow(result, target="copy_run", adapter="snakemake-v9")
```

Rules:

- Public functions return typed result objects, not raw dicts.
- Errors are exceptions with stable codes; the CLI/protocol maps them.
- No import-time logging/file/YAML side effects.
- The core never calls `sys.exit`.

## 6. CLI (`gvne`)

| Command | Purpose |
| --- | --- |
| `gvne validate <scene|module|repo>` | Schema/graph/adapter validation |
| `gvne build <scene> -o <dir>` | Build Snakefile/config and optional package |
| `gvne run <build-dir> [target]` | Run through the selected adapter |
| `gvne lock <scene>` | Resolve/write/update the lockfile |
| `gvne modules list <repo>` | List manifest modules |
| `gvne modules get <repo> <module>` | Show metadata/params schema |
| `gvne migrate repo <path-or-url>` | v1 repository conversion |
| `gvne migrate scene <file>` | v1 scene conversion |
| `gvne test` | Run module/core tests |
| `gvne version` | Tool/schema/adapter versions |

All commands support `--json` for machine-readable output. Exit codes:

- `0` success
- `2` validation/user error
- `3` execution error
- `4` unsupported/missing dependency
- `5` internal error

The CLI is the first integration target; Electron must not be required to test
the core.

## 7. Service protocol v2

A long-lived sidecar exposes JSON-RPC 2.0 over stdio. Use newline-delimited JSON
(one object per line); logs go to stderr. The protocol is versioned and
validated on both sides.

### 7.1 Handshake

```jsonc
// request
{ "jsonrpc": "2.0", "id": 1, "method": "initialize",
  "params": { "client": "desktop/0.5.0", "protocol": 2 } }
// response
{ "jsonrpc": "2.0", "id": 1,
  "result": {
    "protocol": 2,
    "core": "0.5.0",
    "schema_version": 2,
    "adapters": ["snakemake-v9", "snakemake-v8"],
    "capabilities": ["schema-v2", "cancel", "events", "lockfile"]
  } }
```

If the handshake fails, Electron falls back to one-shot `ProcessQuery` and shows
a non-blocking warning.

### 7.2 Methods

| Method | Purpose |
| --- | --- |
| `modules/list` | List repository modules from the manifest |
| `modules/get` | Get module metadata + params schema |
| `validate` | Validate scene/module/repo |
| `build` | Build workflow artifact |
| `lock/update` | Resolve/update lockfile |
| `run/start` | Start a run; returns `run_id` |
| `run/cancel` | Cancel a run |
| `run/status` | Query run state |
| `migrate/repo` | Convert a v1 repository |
| `migrate/scene` | Convert a v1 scene |
| `shutdown` | Stop the service |

### 7.3 Notifications

- `run/event` — structured run state (`queued`, `running`, `job_started`,
  `job_finished`, `error`, `completed`).
- `log` — streamed log lines with level/source.
- `progress` — long-running build/migration progress.

### 7.4 Errors

Use JSON-RPC error objects with a stable `data.code`:

```jsonc
{ "jsonrpc": "2.0", "id": 7,
  "error": { "code": -32602, "message": "Invalid params",
             "data": { "code": "SCHEMA_INVALID", "detail": "..." } } }
```

Required codes: `SCHEMA_INVALID`, `MODULE_NOT_FOUND`, `LOCK_MISMATCH`,
`ADAPTER_UNAVAILABLE`, `EXECUTION_FAILED`, `CANCELLED`, `UNSUPPORTED_FORMAT`.

## 8. Execution adapter

```python
class ExecutionAdapter(Protocol):
    name: str
    version: str

    def probe(self) -> Capabilities: ...
    def lint(self, snakefile: Path) -> LintResult: ...
    def dag(self, snakefile: Path, workdir: Path) -> Dag: ...
    def list_targets(self, snakefile: Path, workdir: Path) -> list[str]: ...
    def delete_all_output(self, snakefile: Path, workdir: Path) -> Result: ...
    def run(self, request: RunRequest) -> RunHandle: ...
    def cancel(self, run_id: str) -> None: ...
```

Rules:

- No private Snakemake access outside the adapter.
- The adapter owns version-specific workarounds (including the conda version
  check) and plugin assumptions.
- `run` returns a handle/event stream; it does not block the service.
- The core never builds shell strings; use argv arrays and `shell=False`.
- Capability probes drive UI options.

## 9. Snakemake appendix

### 9.1 Current call inventory

| Current function | Mechanism | Adapter method | v9 risk |
| --- | --- | --- | --- |
| `Build` (blocks) | Pure string join | `build` (core) | None |
| `Lint`/`LintContents` | `snakemake --lint json` | `lint` | Output format changes |
| `DagLocal`/`LoadWorkflow` | `snakemake --d3dag` | `dag` | JSON/schema changes |
| `DeleteAllOutput` | `--delete-all-output` | `delete_all_output` | CLI changes |
| `Launch_cmd` | `snakemake --snakefile ...` | `run`/`command` | Arg changes |
| `SnakemakeRun` builtin | `snakemake.cli.main` | `run` | API/CLI entry changes |
| `SnakemakeRun` system | `Popen(shell=True)` | `run` | Existing quoting bug; must fix |
| `CheckNodeDependencies` | missing-input stderr parsing | `validate`/`dag` | Text format changes |
| `--list` target mapping | CLI output parsing | `list_targets` | Output changes |
| Conda version check | private `Conda._check_version` | adapter init | Removed/changed |
| `grapevne_helper` | runtime `pip install` | core build | Must remove |

### 9.2 Version policy

- **v9 target**, **v8 temporary fallback**, **v7 unsupported**.
- Pin Snakemake and storage plugins as a set.
- Add a CI lane for the next major when it appears; do not let private APIs leak
  outside the adapter.
- If v9 parity fails before the `0.5.0` cut, ship v8 default + v9 opt-in and
  finish in `0.5.x`.

### 9.3 v9 parity gate

v9 becomes default only when all pass:

- [ ] Build/lint/DAG/list/run/delete-output on flat, multi-port, hierarchical,
      remote, alert and env-less workflows.
- [ ] Optional/multiple ports and group/hierarchical targets.
- [ ] Config-path variants (`configfile:` not at the default path).
- [ ] Plugin lock resolves; container/handover test passes.
- [ ] No private Snakemake API outside the adapter.
- [ ] Full post-build/E2E suite on macOS, Linux and Windows.
- [ ] Generated workflow contains no runtime package installation.

## 10. Electron integration (strangler)

1. Keep the existing preload/IPC API.
2. Add a service client behind a feature flag; route one domain at a time:
   display → runner → builder → newmodule.
3. Compare service vs one-shot outputs on golden fixtures.
4. Remove `ProcessQuery` call sites only after parity; keep it as a debugging
   fallback for one release.
5. The UI types come from the schema/shared contract, not copied files.

## 11. Testing

| Layer | Tests |
| --- | --- |
| Schema | Fixtures valid/invalid; generated types reproducible |
| Core model | Ports/optionality, links, groups, hierarchical expansion |
| Build | Golden Snakefile/config for representative scenes |
| Repository | Manifest discovery, lockfile, cache, converter |
| Adapter | v8/v9 contract tests; parity gate |
| CLI | Command/exit-code/JSON output tests |
| Protocol | Handshake, validation, cancellation, error mapping |
| E2E | Packaged app + service, multi-OS, container |

## 12. Rollout

1. Skeleton + CLI parity tests, no UI change.
2. Adapter v8/v9 and parity gate.
3. Service behind a flag; domain-by-domain migration.
4. v2 module repository + lockfile.
5. Remove legacy paths; tag `0.5.0` pre-release.
6. Upstream cutover (Phase 6 in the migration path).

## 13. Acceptance criteria

- [ ] `gvne build`/`validate` work on v2 fixtures without Electron.
- [ ] `gvne migrate` converts v1 repo/scene fixtures with a report.
- [ ] JSON-RPC service and one-shot return equivalent results.
- [ ] v9 is default after the parity gate; v8 fallback documented.
- [ ] No `shell=True`, no import-time side effects, no runtime package install.
- [ ] The UI consumes the same contract and no copied TS files remain.

## 14. Open questions

1. Package/CLI naming (`grapevne-core`/`gvne` proposed).
2. NDJSON vs Content-Length framing for JSON-RPC.
3. Whether the service is a child of Electron main or a separate daemon.
4. Minimum Python version (3.12 vs 3.13) after the reset.
5. How much of the renderer IPC should remain for one release after the service
   lands.
