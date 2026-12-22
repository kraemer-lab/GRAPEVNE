# Technical Debt and Defect Register

> Baseline: upstream `main` `cc3d2fd` (2026-12-14), after the v2 reset merge.
> Pre-reset baseline: `legacy-pre-reset` (`c5ba14b`, 2026-01-15).
> IDs are stable; update **Status** and add notes rather than renumbering.
> See [`REFRESH_PLAN.md`](REFRESH_PLAN.md) for sequencing.

## How to use this register

- **Severity**
  - **P0** — data loss, credential exposure, or a crash in a primary workflow.
  - **P1** — functional bug with a clear user-visible wrong result.
  - **P2** — maintainability/testability/robustness issue likely to cause bugs.
  - **P3** — cleanup, consistency, documentation, or low-risk polish.
- **Status**: `Open`, `In progress`, `Fixed`, `Won't fix`, `Needs decision`,
  `Decided` (policy/architecture decision recorded; implementation may be
  pending).
- **Evidence**: `Runtime` means reproduced in this review; `Inspection` means
  established by reading code/config; `CI` means indicated by workflow config;
  `Upstream` means reported in an open issue/PR and not yet reproduced locally.
- When fixing an item, add the regression test and reference the PR in the notes.

## Summary

| ID | Sev | Area | Status | Stage | Title |
| --- | --- | --- | --- | --- | --- |
| TD-001 | P0 | builder/UI | Archived | 1 | Build can recursively delete a user-selected directory |
| TD-002 | P0 | alerts/settings | Resolved | 1 | SMTP credentials stored and emitted in plaintext |
| TD-003 | P0 | builder | Archived | 1 | Alert values injected unescaped into generated Python |
| TD-004 | P0 | builder/UI | Archived | 1 | Group nodes crash workflow builds |
| TD-005 | P1 | builder | Archived | 1 | Workflow alerts emitted once per module |
| TD-006 | P1 | builder | Archived | 1 | `WorkflowAlerts` shares mutable class-level state |
| TD-007 | P1 | renderer | Resolved | 1 | “Delete Results” invokes `LoadWorkflow` |
| TD-008 | P1 | runner/Git | Archived | 1 | `Commit` returns `None` when there is nothing to commit |
| TD-009 | P1 | renderer/settings | Resolved | 1 | Several settings are never persisted; one phantom key |
| TD-010 | P1 | module wizard | Resolved | 1 | Modules without an env still declare `conda: env("env.yaml")` |
| TD-011 | P1 | electron-app | Resolved | 0 | ESLint config ignores every source file |
| TD-012 | P2 | nodemapper | Resolved | 0 | `yarn madge` analyses zero files |
| TD-013 | P2 | nodemapper | Open | 0 | Jest image mock path is misspelled |
| TD-014 | P2 | nodemapper | Open | 0 | No working standalone typecheck; `tsc` fails on lib types |
| TD-015 | P1 | electron-app/web | Open | 1 | Module metadata fetched from `main` despite commit pin |
| TD-016 | P1 | electron-app/web | Resolved | 1 | Config-file list hardcodes `main` |
| TD-017 | P1 | renderer | Open | 1 | Folder state built by string-concatenated JSON |
| TD-018 | P1 | renderer | Resolved | 1 | Build errors reported as success |
| TD-019 | P2 | build | Open | 2 | Shared TS contracts copied into a second package |
| TD-020 | P2 | pyrunner | Archived | 1 | Dead/invalid builder dispatch entries |
| TD-021 | P2 | IPC | Open | 2 | Query protocol is untyped and internally inconsistent |
| TD-022 | P1 | module wizard | Open | 1 | Generated Snakefile/params assumptions break edge cases |
| TD-023 | P1 | runner/electron | Open | 2 | Shell command construction is fragile and injectable |
| TD-024 | P2 | release | Open | 0 | Version, tag and licence drift |
| TD-025 | P2 | runner | Archived | 1 | `IsolatedTempFile` leaks on exception |
| TD-026 | P2 | runner | Archived | 1 | Missing-dependency loop is unbounded |
| TD-027 | P2 | runner | Archived | 2 | Snakemake private API monkey-patched at import |
| TD-028 | P2 | HTTP | Resolved | 1 | No request timeouts or status checks |
| TD-029 | P2 | builder | Archived | 2 | `YAMLToConfig` generates Python by string interpolation |
| TD-030 | P2 | builder | Archived | 1 | Library code calls `exit(1)` |
| TD-031 | P2 | builder | Archived | 2 | Packaging mutates `node.snakefile` |
| TD-032 | P2 | builder | Archived | 2 | String connectors overwrite port metadata |
| TD-033 | P3 | builder | Archived | 2 | Unused direct Snakemake dependency |
| TD-034 | P2 | Python | Archived | 2 | Import-time global side effects |
| TD-035 | P3 | repo hygiene | Resolved | 0 | Generated/cache files tracked in git |
| TD-036 | P2 | build script | Resolved | 0 | `build.sh` backgrounds a `source` command |
| TD-037 | P3 | scripts | Resolved | 0 | Broken shebangs in Python test scripts |
| TD-038 | P2 | renderer | Resolved | 2 | Log text grows without bound |
| TD-039 | P3 | electron-app | Open | 2 | Preload global typings omit APIs |
| TD-040 | P2 | electron-app | Resolved | 2 | `ProcessQuery` can throw/hang; no timeout |
| TD-041 | P2 | electron-app | Resolved | 1 | `ErrorReturn` can itself throw |
| TD-042 | P2 | security | In progress | 2 | Electron renderer has Node integration and no CSP |
| TD-043 | P3 | electron-app | Resolved | 2 | PTY created before app readiness; `HOME` assumption |
| TD-044 | P3 | module wizard | Open | 2 | Dead code and magic strings in wizard |
| TD-045 | P3 | renderer | Resolved | 3 | Duplicate graph-serialisation implementations |
| TD-046 | P2 | tests | Resolved | 2 | No Python type/coverage gates; thin TS tests |
| TD-047 | P2 | supply chain | Resolved | 1 | Miniforge downloaded from unpinned `latest` URLs |
| TD-048 | P3 | tests | Resolved | 0 | Tests are CWD/network sensitive and partly commented out |
| TD-049 | P3 | docs | Open | 0 | Documentation duplication/drift |
| TD-050 | P2 | CI | Open | 0 | Quality gates are green by accident; platform gaps |
| TD-051 | P2 | builder/web | Archived | 1 | Config path assumed instead of read from Snakefile |
| TD-052 | P1 | runner/model | Resolved | 1 | Hierarchical node dependency checks always pass |
| TD-053 | P2 | renderer/model | Archived | 3 | Docstrings lost when hierarchical modules expand |
| TD-054 | P1 | builder/model | Resolved | 1 | Unconnected input namespaces can remain dangling |
| TD-055 | P1 | renderer/settings | In progress | 1 | Local repository entries are not reliably retained |
| TD-056 | P2 | module model | Open | 4 | Lockfile exists; module update/version UX remains |
| TD-057 | P2 | runner/supply chain | Resolved | 2/4 | v9 CLI parity gate passing; app uses external runtime |
| TD-058 | P2 | tests/platform | Resolved | 2 | Legacy E2E suite retired; v2 coverage tracked by TD-074 |
| TD-059 | P3 | CI | Open | 0 | Intermittent PR test failures |
| TD-060 | P3 | packaging | Open | 3 | Renaming the macOS app can break launching |
| TD-061 | P1 | builder/runner | Archived | 1 | Hierarchical leaf target mapping raises `NotImplementedError` |
| TD-062 | P3 | config model | Open | 3 | No direct JSON Schema support; bespoke config metadata |
| TD-063 | P3 | UI/model | Open | 4 | No extendable inputs or editable key-value parameters |
| TD-064 | P3 | execution | Open | 5 | No foreign workflow-system support |
| TD-065 | P3 | observability | Open | 5 | No workflow progress dashboard |
| TD-066 | P3 | UI | Open | 5 | No embedded file browser |
| TD-067 | P3 | governance/docs | Open | 0 | Governance, DPG, survey and example-pipeline backlog |
| TD-068 | P1 | supply chain | Open | 0 | Security dependency PRs are unreviewed/unmerged |
| TD-069 | P2 | repo/PR hygiene | Open | 0 | Stale conflicting Node22win PR #19 |
| TD-070 | P2 | dependency/runtime | Resolved | 0 | `grapevne` is no longer imported or installed at runtime |
| TD-071 | P2 | product/legacy | Decided | 0 | No declared support/deprecation policy for a no-user reset |
| TD-072 | P1 | architecture/packaging | Resolved | 3 | PyInstaller sidecar removed; legacy Python dirs are dev-only |
| TD-073 | P1 | UI/migration | Resolved | 3 | V2-native editing, wizard and legacy scene import in place |
| TD-074 | P2 | tests/UI | Resolved | 3 | Packaged E2E covers list, build, run, scene round-trip |
| TD-075 | P2 | dependencies | Open | 0 | Deferred major upgrades: TS 6/7/ts-loader 10, @types/node 26, Babel 8, ESLint 10, React Flow 12 |
| TD-077 | P2 | electron-app | Resolved | 0 | Terminal exit race aborts Electron on quit |

> Items marked **Archived** cover the deleted legacy Python builder/runner code.
> They are retained for historical context only.

---

## Upstream backlog alignment (checked 2026-12-14)

**Repository state**

- Upstream: `kraemer-lab/GRAPEVNE`. The v2 reset was merged into `main` on
  2026-12-14 (PR #434); the merge commit is `cc3d2fd`. The pre-reset baseline
  is preserved at tag `legacy-pre-reset` (`c5ba14b`).
- Development fork: tracks upstream `main`; two open issues and no open PRs.
- Upstream open backlog: **22 issues + 15 pull requests** before the reset
  merge. Only the V1 EPIC (#291) carries a priority label; most issues are
  unlabelled and unmilestoned.
- Upstream release state: `v0.5.1` (2026-12-15); package metadata `0.5.1`. The previous release tag is `v0.5.0`.
- **Development/testing policy:** development happens on a fork; validated
  changes merge upstream through pull requests. Triage the pre-reset bot PRs
  after cutover (see `AGENTS.md` §8 and `MIGRATION_PATH.md` §0.1).

**Issue/PR → register map**

| Upstream item | Register | Relationship / action |
| --- | --- | --- |
| #291 `[EPIC] V1 Launch` (P0) | TD-051–TD-054 | EPIC’s unchecked P0 items (#16, #103, #164, #308) are still open; treat as launch blockers. |
| #16 config filename | **TD-051** | Builder/UI assume `config/config.yaml`; parse `configfile:` first. |
| #103 hierarchical validation | **TD-052** | Dependency checks use the wrong node after expansion; they can pass vacuously. |
| #164 expanded-module docstrings | **TD-053** | Expansion drops per-submodule docstrings. |
| #308 dangling input namespaces | **TD-054** | Unconnected ports keep stale namespaces; should be nulled/handled. |
| #397 local repository list | **TD-055** (also TD-009) | User report on 0.4.2: local folder disappears after add; reproduce and fix persisted repo state. |
| #388 module versioning | **TD-056** | Pinned commits exist but no lockfile/update UX or semver story. |
| #399 Snakemake 7/8/9 | **TD-057** (also TD-027) | Pin Snakemake 9.27.2; v7/v8 unsupported; no compatibility matrix. |
| #356 Windows multi-module tests | **TD-058** (also TD-050) | E2E multi-module tests skip on Windows. |
| #265 intermittent PR failures | **TD-059** | Historical CI flakiness. |
| #157 app rename on macOS | **TD-060** | Reported on 0.2.1; retest on current packaging. |
| fork#13 hierarchical leaf target | **TD-061** (also TD-004) | `NotImplementedError` when a submodule is the leaf. |
| #421 JSON Schema support | **TD-062** | Architectural: schema-driven config, validation and UI widgets. |
| #213 / #278 extendable inputs, editable key-values | **TD-063** | UI/config model extensions. |
| #290 foreign workflow systems | **TD-064** | Nextflow/foreign-WMS handover. |
| #111 / #255 workflow dashboard | **TD-065** | Run monitoring/progress events. |
| #306 embedded file browser | **TD-066** | UI feature. |
| #277 CLAs/DCO, #257 DPG, #97 survey, #254/#6 pipelines | **TD-067** | Governance/docs/research backlog; not code bugs. |
| PRs #411–#433 (Dependabot/pre-commit) | **TD-068** | Unmerged dependency/security updates; several conflict; #412 has failing checks. |
| fork#19 Node22win | **TD-069** | Conflicting and stale; much of the branch is already superseded by #416/macos15. Triage and close. |
| `grapevne` PyPI (external, no repo issue) | **TD-070** | Retired and archived; runtime `pip install` and `defs` imports are local risks. |
| Maintainer direction / no active users | **TD-071** | **Decided:** Node-first reset; v2 only; module repos may be redesigned; v1 import-only. |

**Notable PR/CI observations**

- The Dependabot PRs have **no checks** and no review. Security-relevant bumps
  include `node-forge` (HIGH ASN.1 advisories), `js-yaml` (prototype pollution
  in merge), `axios` (DoS via `__proto__`), `lodash` (prototype pollution) and
  `webpack` (information bypass).
- `#418` proposes Electron 35, but the local tree already uses Electron 37, so
  it is obsolete.
- `#412` (pre-commit autoupdate) has failing `docs`, `electron-app` and build
  checks; it also auto-formats `builder.py` and docs. Triage separately from the
  dependency PRs.
- `#19` touches 50+ files, is `CONFLICTING`, and includes MUI v7 fixes that are
  already present on `main` (e.g. `slotProps`, datagrid `selectionModel.ids`).
  Do not merge as-is; diff against `main` and close as superseded.

**How this snapshot was taken**

```bash
gh issue list -R kraemer-lab/GRAPEVNE --state open --limit 200
gh pr    list -R kraemer-lab/GRAPEVNE --state open --limit 200
gh issue list -R kraemer-lab/GRAPEVNE   --state open --limit 200
gh pr    list -R kraemer-lab/GRAPEVNE   --state open --limit 200
gh api repos/kraemer-lab/GRAPEVNE/commits/main
```

Repeat before each release or quarterly architecture review; update the table
and issue-derived entries rather than creating a parallel list.

---

## P0 — fix before any feature work

### TD-001 — Build can recursively delete a user-selected directory

**Status:** Archived · **Evidence:** Inspection · **Stage:** 1

**Location:** `builder/builder/builder.py:528-558` (`SaveWorkflow`),
`electron-app/src/pyrunner/pyrunner.py:223-265`,
`nodemapper/src/gui/Builder/components/MenuBuildModule.tsx:44-47`.

**Problem:** `SaveWorkflow(..., clean_build=True)` calls
`shutil.rmtree(build_path, ignore_errors=True)`. The renderer passes a path
derived from the selected repository/module:

```ts
dispatch(build_fcn(`${repo}/workflows/${org}/${type}s/${name}`));
```

Selecting “build to existing module” therefore deletes that module before
writing. The UI does show an “Overwrite existing module?” confirmation for a
module it already knows about, but the backend accepts **any** path and has no
containment check; an incorrect repository setting, symlink, or a direct/other
caller can delete unrelated files with no backup.

**Fix:** Build into a fresh temporary directory, validate the destination, then
atomically replace only a known module subtree; never recurse-delete a path that
is not demonstrably inside the selected repository's `workflows/` tree. Keep the
UI confirmation and add a backend preflight check.

**Tests:** Unit test that a path outside the repository/temp root is rejected;
integration test that an existing module is replaced without touching siblings.

---

### TD-002 — SMTP credentials stored and emitted in plaintext

**Status:** Resolved · **Evidence:** Inspection · **Stage:** 1

**Location:** `builder/builder/builder.py:159-205`;
`electron-app/src/handles.ts:408-420`;
`nodemapper/src/redux/middleware/settings.ts:53-69`;
`nodemapper/src/redux/reducers/settings.ts:26-52`.

**Problem:** Email username/password live in `electron-store` as plaintext JSON.
`AddWorkflowAlerts` embeds them (and the sender/recipient values) directly into
the generated `workflow/Snakefile`. Any shared build zip or repository commit
can leak credentials.

**Fix:** Store secrets in the OS keychain (e.g. `keytar`) or require environment
variables. Never serialise passwords into build artifacts; generate the alert
code to read `GRAPEVNE_EMAIL_USERNAME`/`PASSWORD` (the builder already has a
partial fallback). Redact logs and `DebugPrint`-style output.

**Tests:** Snapshot generated Snakefile with a configured password and assert it
does not appear.


**Resolution:** Workflow email alerts and plaintext SMTP credential handling were removed from the application path.

---

### TD-003 — Alert values injected unescaped into generated Python

**Status:** Archived · **Evidence:** Inspection · **Stage:** 1

**Location:** `builder/builder/builder.py:183-205`.

**Problem:** `create_alert` builds source with
`f'            body="{body}",\n'` etc. A subject/body/recipient containing a
double quote, backslash or newline produces invalid Python or changes the
generated program. Combined with TD-002, it is also an injection vector.

**Fix:** Serialise values with `repr()`/`json.dumps()` (or emit a separate data
file and load it at runtime). Add escaping tests for quotes, newlines and
non-ASCII.

---

### TD-004 — Group nodes crash workflow builds

**Status:** Archived · **Evidence:** Runtime (reproduced) · **Stage:** 1

**Location:** `builder/builder/builder.py:984-998`;
`nodemapper/src/gui/Builder/components/SelectionContextMenu.tsx:54-80`.

**Problem:** Group nodes are React Flow nodes with `data.config.type = null`.
`GetModuleListJSON` sends them to the backend. `BuildFromJSON` iterates every
item and calls `item["type"].casefold()`; for `None` this raises:

```text
AttributeError: 'NoneType' object has no attribute 'casefold'
```

Reproduced with a minimal two-item payload containing a group and a module.

**Fix:** Skip `None`/group types in `BuildFromJSON` (and in connector handling),
or filter them in `GetModuleListJSON`. Add a test that grouping two modules and
building succeeds.

---

## P1 — user-visible correctness

### TD-005 — Workflow alerts emitted once per module

**Status:** Archived · **Evidence:** Runtime (reproduced) · **Stage:** 1

**Location:** `builder/builder/builder.py:129-147`.

**Problem:** `s += self.AddWorkflowAlerts()` is inside the `for node in
self.nodes` loop. A two-module workflow with alerts enabled contains two
`onsuccess:` and two `onerror:` handlers; Snakemake expects a single handler and
will fail or misbehave.

**Fix:** Move the call after the loop. Add a two-module regression test asserting
exactly one of each handler.

---

### TD-006 — `WorkflowAlerts` shares mutable class-level state

**Status:** Archived · **Evidence:** Runtime (reproduced) · **Stage:** 1

**Location:** `builder/builder/workflow_alerts.py:24-30`.

**Problem:** `email_settings = EmailSettings()`, `onsuccess = Message()`, etc.
are unannotated class attributes, so every `WorkflowAlerts()` instance shares
the same objects. Setting a subject on one alert mutates all instances. This
also makes the builder non-reentrant.

**Fix:** Use dataclass fields with `field(default_factory=...)`, or initialise in
`__init__`. Add a test asserting independent instances.

---

### TD-007 — “Delete Results” invokes `LoadWorkflow`

**Status:** Resolved · **Evidence:** Inspection · **Stage:** 1

**Location:** `nodemapper/src/redux/middleware/runner.ts:28-36`.

**Problem:** The action is `runner/delete-results`, but the handler awaits
`runnerAPI.LoadWorkflow(query)`. Results are not deleted and the UI refreshes as
if they were.

**Fix:** Call `runnerAPI.DeleteResults(query)`. Add a unit test or E2E assertion
on the console response channel.

---

### TD-008 — `Commit` returns `None` when there is nothing to commit

**Status:** Archived · **Evidence:** Inspection · **Stage:** 1

**Location:** `runner/runner/github/github.py:335-379`.

**Problem:** The “nothing staged” branch is a bare `return`, unlike every other
path which returns a status dict. The sidecar treats the result as a successful
body; the renderer subsequently dereferences `response['body']`/`msg` and can
throw. The guard also checks `repo.untracked_files` but does not stage them, so
“nothing staged + untracked files” proceeds to create an empty commit (or error).

**Fix:** Return a consistent `{status,message}` for every path; distinguish “no
staged changes” from “untracked only”. Make this an explicit discriminated
result type.

---

### TD-009 — Several settings are never persisted; one phantom key

**Status:** Resolved · **Evidence:** Inspection · **Stage:** 1

**Location:** `nodemapper/src/redux/middleware/settings.ts:53-69`.

**Problem:** `WriteStoreConfig` persists `package_modules_in_workflow` (not in
`ISettingsState`) and omits `hide_params_in_module_info`, `workflow_alerts`,
`vneyard_url` and `snap_to_grid`. Users lose email alert configuration and
several UI preferences on restart; the unknown key is merged into state by
`settingsUpdateSettings`.

**Fix:** Serialise a schema-versioned subset that exactly matches
`ISettingsState`; migrate old configs; add a round-trip test.


**Resolution:** WriteStoreConfig now persists the supported settings state; removed keys are no longer written.

---

### TD-010 — Modules without an env still declare `conda: env("env.yaml")`

**Status:** Resolved · **Evidence:** Inspection · **Stage:** 1

**Location:** `electron-app/src/newmodule.ts:133-138` and `:186-202`.

**Problem:** The environment file is written only when `config.env !== ''`, but
the generated Snakefile always includes:

```python
    conda:
        env("env.yaml")
```

Since the default Snakemake arguments include `--use-conda`, a module created
without an environment fails at run time with a missing env file.

**Fix:** Only emit the `conda:` directive when an environment was provided, or
write a minimal valid `env.yaml`.


**Resolution:** The generator now only emits `conda:` and the environment file when an environment is configured.

---

### TD-015 — Module metadata fetched from `main` despite commit pin

**Status:** Open · **Evidence:** Inspection · **Stage:** 1

**Location:** `electron-app/src/web.ts:89-170`, `:424-456`.

**Problem:** The module listing pins each workflow to a commit SHA, but
`GetModuleConfigFile` and `GetModuleDocstring` build raw URLs with `/main/`. If
the repository moves between listing and opening/building, the UI shows config
for a different revision than the workflow that will run.

**Fix:** Reuse the module's `branch`/`tag`/`commit` from the GitHub descriptor
(or thread it through the config query). Add a test that the URL includes the
pinned revision.

---

### TD-016 — Config-file list hardcodes `main`

**Status:** Resolved · **Evidence:** Inspection · **Stage:** 1

**Location:** `electron-app/src/web.ts:558-617` (notably `:586`).

**Problem:** The config-file picker fetches from `main` even for pinned modules,
so it can offer files that do not exist at the pinned commit.

**Fix:** Use the same revision helper as TD-015.


**Resolution:** The obsolete config-file-list IPC/API path was removed.

---

### TD-017 — Folder state built by string-concatenated JSON

**Status:** Resolved · **Evidence:** Inspection · **Stage:** 1

**Location:** `nodemapper/src/redux/reducers/display.ts:33-35`.

**Problem:**

```ts
state.folderinfo = '{"foldername": "' + action.payload + '",  "contents": []}';
```

A Windows path (`C:\...`), a quote, or a newline produces invalid JSON. The
middleware immediately calls `JSON.parse` on this state, so the folder view
breaks on common paths.

**Fix:** Store a structured object (or `JSON.stringify({foldername, contents})`).

---

**Resolution:** Folder state is now serialised with `JSON.stringify`, with a regression test for quotes and Windows paths.

### TD-018 — Build errors reported as success

**Status:** Resolved · **Evidence:** Inspection · **Stage:** 1

**Location:** `nodemapper/src/redux/middleware/builder.ts:380-407`.

**Problem:** `BuildAs` calls the backend and unconditionally logs
`returncode: 0`, clears the progress flag and sets an idle status. If the query
failed, the UI still says the build completed and post-build tests can observe a
false success. It also does not surface `result['body']` error text.

**Fix:** Check `returncode`, display/log the error, and only signal success on a
valid response. Keep the console response shape stable for E2E tests.


**Resolution:** BuildAs and BuildAndRun now inspect return codes, surface the failure detail and only report success for valid responses.

---

### TD-022 — Generated Snakefile/params assumptions break edge cases

**Status:** Open · **Evidence:** Inspection · **Stage:** 1

**Location:** `electron-app/src/newmodule.ts:109-208`.

**Problem:** Besides TD-010:

- `yaml.load(config.params)` can return a scalar/array/undefined; the code
  assumes an object (`for...in`, `Object.keys`) and writes `params:` blindly.
- `params` may be missing while the Snakefile still emits a `params:` block only
  when truthy, but `outdir`/aliases are computed earlier.
- The command rewrite only handles `{params["x"]}` / `{params['x']}`; other
  documented forms are left untouched.

**Fix:** Validate the parsed params as a mapping, default to `{}`, and use a
typed template builder shared with tests.

---

### TD-023 — Shell command construction is fragile and injectable

**Status:** Open · **Evidence:** Inspection · **Stage:** 2

**Location:** `runner/runner/snakemake_runner/snakefile.py:513-539`, `:542-657`;
`electron-app/src/pyrunner.ts:119-137`; `handles.ts:180-222`.

**Problem:** Commands are joined with spaces and passed to `shell=True`;
terminal wrappers interpolate `workdir`/`cmd` into AppleScript, `cmd.exe` and
`x-terminal-emulator` strings. Paths with spaces break, and shell
metacharacters in user settings (`snakemake_args`, environment values, paths)
are interpreted. `Launch_cmd` also splits `args` on spaces
(`runner/runner/runner.py:55`), so quoted values cannot survive.

**Fix:** Build `argv` arrays end to end, use `subprocess.run(argv, shell=False)`,
and quote platform-specific terminal wrappers with an escaping library. Parse
user args with `shlex.split` (and a Windows equivalent) at one boundary.

---

## P2 — robustness, maintainability, quality

### TD-011 — ESLint config ignores every source file

**Status:** Resolved · **Evidence:** Runtime · **Stage:** 0

**Location:** `electron-app/eslint.config.mjs`.

**Problem:** The flat config mixes legacy options (`env`, `extends`, `parser`,
`parserOptions`) with flat-config fields. ESLint reports “File ignored because no
matching configuration was supplied” for all 11 source files and exits 0. The CI
job therefore never lints the Electron code.

**Fix:** Rewrite as a real flat config (`languageOptions.parser`, `plugins`,
`rules`, `files`), add it to a Node CI job, and require zero warnings for new
code. Confirm with `eslint --max-warnings=0`.


**Resolution:** Replaced the invalid flat config with a working TypeScript flat config. Electron lint now reports real findings.

---

### TD-012 — `yarn madge` analyses zero files

**Status:** Resolved · **Evidence:** Runtime · **Stage:** 0

**Location:** `nodemapper/package.json:22` (`madge --circular src/`).

**Problem:** Output is “Processed 0 files” and the command still succeeds, giving
a false green circular-dependency check.

**Fix:** Invoke madge with explicit extensions, e.g.
`madge --circular --extensions ts,tsx src`, and fail if zero files are found.


**Resolution:** The script now passes `--extensions ts,tsx`; it analyses 120 files with no circular dependencies.

---

### TD-013 — Jest image mock path is misspelled

**Status:** Resolved · **Evidence:** Inspection · **Stage:** 0

**Location:** `nodemapper/jest.config.mjs:21`; `nodemapper/test/__mocks__/`.

**Problem:** The mapper points at `fileMock.js`; the file is `fileMocks.js`.
Tests that import images will fail or silently resolve incorrectly.

**Fix:** Rename the file or correct the mapper; add a test that imports an asset.

---

**Resolution:** The Jest module mapper now points at the existing `fileMocks.js`.

### TD-014 — No working standalone typecheck; `tsc` fails on lib types

**Status:** Resolved · **Evidence:** Runtime · **Stage:** 0

**Location:** `nodemapper/tsconfig.json`; `nodemapper/package.json` scripts.

**Problem:** There is no `typecheck` script. Running `npx tsc --noEmit` fails on
`@reactflow`/MDX/Storybook declaration files (`Cannot find namespace 'JSX'`,
`DOMRectReadOnly` mismatch) because `skipLibCheck` is not enabled, and the
config does not use `strict`. Webpack emits successfully, so the failure is
hidden.

**Fix:** Enable `strict`, `skipLibCheck`, and add `"typecheck": "tsc --noEmit"`
to scripts/CI. Fix genuine app errors surfaced by strict mode.

---

**Resolution:** `nodemapper` now has a `typecheck` script with `skipLibCheck` enabled and runs it in CI. Strict-mode cleanup remains incremental follow-up work.

### TD-019 — Shared TS contracts copied into a second package

**Status:** Open · **Evidence:** Inspection · **Stage:** 2

**Location:** `electron-app/src/api.ts`, `electron-app/src/types.ts`,
`nodemapper/src/api.ts`, `nodemapper/src/types.ts`;
`electron-app/build_deps.sh` (`cp src/api.ts ../nodemapper/src`).

**Problem:** The copies are tracked and identical. A build rewrites the
nodemapper source tree, dirtying git; edits in the wrong copy are silently
overwritten; the two packages can drift.

**Fix:** Extract a tiny `shared/` TypeScript package (or generate `.d.ts` into a
gitignored directory) and import it from both. Stop copying files during build.

---

### TD-020 — Dead/invalid builder dispatch entries

**Status:** Archived · **Evidence:** Inspection · **Stage:** 1

**Location:** `electron-app/src/pyrunner/pyrunner.py:266-279`.

**Problem:** The Python dispatcher calls `builder.GetModulesList(...)`, which does
not exist (module discovery lives in `web.ts`), and
`builder.CleanBuildFolder(...)` returns `None`, which is then used as a
`returncode`. The `get-remote-modules` branch is currently unreachable because
`main.ts` routes it to `handles.builder_GetRemoteModules`, but the dead code is a
landmine.

**Fix:** Remove dead branches; make `CleanBuildFolder` return a status object or
have the dispatcher set the return code itself.

---

### TD-021 — Query protocol is untyped and internally inconsistent

**Status:** Open · **Evidence:** Inspection · **Stage:** 2

**Location:** `electron-app/src/pyrunner/pyrunner.py:192-412`;
`electron-app/src/handles.ts`; `nodemapper/src/redux/middleware/*`.

**Problem:** Requests/responses are `Record<string, unknown>` at every boundary.
`body` is sometimes an object, sometimes a JSON string; `returncode` is optional;
some handlers return raw values (e.g. `newmodule/build`, `builder/get-module-
config-files-list`) instead of the envelope. Every consumer re-implements shape
checks and error handling.

**Fix:** Define a discriminated request/response schema (TypeScript types +
Python `TypedDict`/Pydantic), validate at the IPC boundary, and return a uniform
`{ok: true, data} | {ok: false, error}`. Version the protocol for sidecar/app
skew.

---

### TD-024 — Version, tag and licence drift

**Status:** Resolved · **Evidence:** Inspection · **Stage:** 0

**Location:** `electron-app/package.json`, `nodemapper/package.json`,
`builder/pyproject.toml`, `runner/pyproject.toml`,
`electron-app/pyproject.toml`, `LICENSE`, package `license` fields.

**Problem:** Components are at `0.4.2`, except `electron-app/pyproject.toml` at
`0.4.1`; the latest git tag is `v0.3.1` (160 commits behind), so no release
matches the metadata. `LICENSE` is MIT, `electron-app` declares ISC, and
`nodemapper` declares MIT. `builder`/`runner` declare no licence.

**Fix:** Choose one licence, add SPDX fields everywhere, derive versions from a
single source (or add a `scripts/check-versions.py`), and tag `v0.4.2`/`v0.5.0`
before the next release.

---

**Resolution:** All three package manifests are now `0.5.0` and MIT licensed. `scripts/check-versions.mjs` enforces version and licence consistency in CI; the `v0.5.0` tag is created after final release validation.

### TD-025 — `IsolatedTempFile` leaks on exception

**Status:** Archived · **Evidence:** Inspection · **Stage:** 1

**Location:** `runner/runner/snakemake_runner/snakefile.py:495-510`.

**Problem:** The context manager yields before cleanup and has no
`try/finally`. If the body raises (common for lint/DAG failures), the temporary
file and directory remain on disk.

**Fix:** Wrap `yield` in `try/finally`, use `TemporaryDirectory` cleanup, and
test by forcing an exception inside the context.

---

### TD-026 — Missing-dependency loop is unbounded

**Status:** Archived · **Evidence:** Inspection · **Stage:** 1

**Location:** `runner/runner/snakemake_runner/snakefile.py:426-442`.

**Problem:** `while file_list := ...` touches reported missing files and repeats.
If Snakemake keeps reporting the same missing path (e.g. a directory, an
unreadable path, or a rule that cannot be satisfied), the loop never terminates.

**Fix:** Track already-seen dependencies, cap iterations, and fail with a clear
error listing unresolved inputs.

---

### TD-027 — Snakemake private API monkey-patched at import

**Status:** Archived · **Evidence:** Inspection · **Stage:** 2

**Location:** `runner/runner/snakemake_runner/snakefile.py:37-63`.

**Problem:** Replacing `snakemake.deployment.conda.Conda._check_version` relies
on private internals and executes on import. A Snakemake upgrade may change the
signature/behaviour or fail silently.

**Fix:** Move the workaround behind an explicit feature flag/initialiser, pin
Snakemake exactly, and add an integration test that asserts the intended
behaviour against the pinned version. Re-evaluate on each upgrade.

---

### TD-028 — No request timeouts or status checks

**Status:** Resolved · **Evidence:** Inspection · **Stage:** 1

**Location:** `builder/builder/builder.py:96`, `:454`, `:522`;
`electron-app/src/web.ts` (all `axios.get` calls).

**Problem:** `requests.get`/`axios.get` have no timeout; GitHub outages or slow
networks hang the sidecar/UI indefinitely. `_ReadFile` does not check
`status_code`, so a 404 page is parsed as YAML/Snakefile. GitHub API rate-limit
responses are treated as success in several places.

**Fix:** Add explicit timeouts, `raise_for_status`, typed error propagation and
user-visible retry guidance. Cache/backoff for GitHub.


**Resolution:** Added explicit 30-second timeouts to GitHub/raw HTTP requests and renderer master-list requests.

---

### TD-029 — `YAMLToConfig` generates Python by string interpolation

**Status:** Archived · **Evidence:** Inspection · **Stage:** 2

**Location:** `builder/builder/builder.py:900-933`.

**Problem:** Config values are emitted as `config["key"]="{value}"`, so quotes,
backslashes, newlines and non-string types are mishandled; nested dicts/lists
are flattened with ad-hoc formatting. It is used to inline config into a
Snakefile for dependency checks.

**Fix:** Prefer Snakemake's `configfile:` directive or serialise with `repr`/JSON
and `json.loads` at runtime. Add round-trip tests with quotes/newlines.

---

### TD-030 — Library code calls `exit(1)`

**Status:** Archived · **Evidence:** Inspection · **Stage:** 1

**Location:** `builder/builder/builder.py:936-948`.

**Problem:** `BuildFromFile` calls `exit(1)` on missing/invalid JSON. When used
as a library (from the sidecar or another tool), this kills the process instead
of raising a catchable error and returning a structured response.

**Fix:** Raise `FileNotFoundError`/`ValueError` (or a domain exception); handle it
in the CLI `__main__` and in `pyrunner.post`.

---

### TD-031 — Packaging mutates `node.snakefile`

**Status:** Archived · **Evidence:** Inspection · **Stage:** 2

**Location:** `builder/builder/builder.py:373-385`, `:464-475`.

**Problem:** `PackageModule_Local/Remote` rewrite `node.snakefile` in place.
Repeated builds, single-file builds, or tests share state depending on order and
on whether packaging ran first. This makes `Model` non-idempotent.

**Fix:** Return the new path or a copy of the node; keep the model immutable
during serialisation.

---

### TD-032 — String connectors overwrite port metadata

**Status:** Archived · **Evidence:** Inspection · **Stage:** 2

**Location:** `builder/builder/builder.py:643-664`.

**Problem:** A namespace connector sets `node_to.ports = get_port_spec(...)`,
discarding any existing labels/mappings on the target module. Dict connectors
mutate only matching refs. The asymmetry is surprising and limits composite-port
metadata.

**Fix:** Merge the generated spec into existing ports, preserving labels/mapping;
document the intended precedence.

---

### TD-034 — Import-time global side effects

**Status:** Archived · **Evidence:** Inspection · **Stage:** 2

**Location:** `builder/builder/builder.py:32-39`;
`runner/.../snakefile.py:69-77`;
`electron-app/src/pyrunner/pyrunner.py:19-27`;
`builder/builder/quoted_yaml.py:9`.

**Problem:** Importing modules configures global logging (different file paths),
registers a global YAML string representer, and monkey-patches Snakemake. Library
consumers cannot opt out; tests/parallel runs interfere.

**Fix:** Use explicit `configure_logging()`/`install_yaml_representer()` called
by entry points; keep imports side-effect free.

---

### TD-038 — Log text grows without bound

**Status:** Resolved · **Evidence:** Inspection · **Stage:** 2

**Location:** `nodemapper/src/redux/reducers/builder.ts:191-199`.

**Problem:** Every log event is appended to `state.logtext` forever; long builds
or repeated test builds cause unbounded renderer memory and slow re-renders.

**Fix:** Cap the buffer (ring buffer or last N KB) and virtualise the log view.


**Resolution:** The renderer log buffer is capped at 200,000 characters.

---

### TD-040 — `ProcessQuery` can throw/hang; no timeout

**Status:** Resolved · **Evidence:** Inspection · **Stage:** 2

**Location:** `electron-app/src/pyrunner.ts:26-82`.

**Problem:** `JSON.parse(stdout)` runs inside the `close` handler with no
`try/catch`; a stray `print()` or truncated output becomes an unhandled
exception. There is no timeout, and on `error` the promise rejects with a plain
object while the child is not killed.

**Fix:** Wrap parsing, return a structured protocol error, add a configurable
timeout/kill, and include stderr/stdout in the error payload.

---

### TD-041 — `ErrorReturn` can itself throw

**Status:** Resolved · **Evidence:** Inspection · **Stage:** 1

**Location:** `electron-app/src/handles.ts:21-38`.

**Problem:** It reads `err.response`, `err.message`, then string-concatenates
`err` assuming an object. A thrown string/number (or `undefined`) can throw
again inside the error path, hiding the original failure.

**Fix:** Narrow with `instanceof Error`/`axios.isAxiosError`, fall back to
`String(err)`, and never throw from an error formatter.


**Resolution:** ErrorReturn now handles null/undefined/string/Error values without throwing from the formatter.

---

### TD-042 — Electron renderer has Node integration and no CSP

**Status:** In progress · **Evidence:** Inspection · **Stage:** 2

**Location:** `electron-app/src/main.ts:21-30`;
`nodemapper/index.html`.

**Problem:** `nodeIntegration: true` disables the renderer sandbox; no explicit
`contextIsolation`/`sandbox`/`webSecurity` policy is set, and `index.html` has no
CSP. The renderer displays remote-derived strings (module names, configs,
docstrings) and is the main attack surface.

**Fix:** Set `nodeIntegration: false`, `contextIsolation: true`, `sandbox: true`;
keep all privileged operations in the main process/preload; add a restrictive
CSP; validate/sanitise remote content.


**Resolution:** Renderer Node integration is disabled, context isolation is explicit, and packaged builds receive a restrictive CSP. Sandbox hardening remains a follow-up.

---

### TD-046 — No Python type/coverage gates; thin TS tests

**Status:** Resolved · **Evidence:** Inspection · **Stage:** 2

**Location:** `builder/run_tests.sh`, `runner/run_tests.sh`,
`builder/pyproject.toml`, `runner/pyproject.toml`,
`nodemapper`/`electron-app` test configs.

**Problem:** `mypy` invocations are commented out; no `pytest-cov` or coverage
threshold. Renderer tests are smoke tests; Electron tests cover only parts of
`web.ts`/`newmodule.ts`. Critical paths (alerts, groups, settings persistence,
Git commit) are untested.

**Fix:** Add `pytest-cov` with a modest threshold, `mypy` on new/typed modules,
component tests for the bugs in this register, and a coverage report in CI.

---

### TD-047 — Miniforge downloaded from unpinned `latest` URLs

**Status:** Resolved · **Evidence:** Inspection · **Stage:** 1

**Location:** `electron-app/install_miniforge.sh`;
`electron-app/src/pyrunner/Dockerfile`.

**Problem:** Test/bundle dependencies are fetched from `releases/latest` with no
version or checksum. Builds are non-reproducible and a compromised/upstream
change can break releases.

**Fix:** Pin a Miniforge version and verify a SHA-256; mirror or cache in CI.

**Resolution:** The Miniforge scripts and PyInstaller sidecar were removed.
The workflow runtime now uses a pinned `micromamba` release downloaded by
`electron-app/scripts/fetch-micromamba.mjs`, with a published SHA-256 check, and
a pinned Snakemake environment (ADR-0008).

---

## P3 — cleanup and consistency

### TD-033 — Unused direct Snakemake dependency

**Status:** Archived · **Evidence:** Inspection · **Stage:** 2

`builder/pyproject.toml` declares `snakemake<9`, but `builder` code does not
import Snakemake directly (it is imported by `runner` and `grapevne`). Remove it
if the lock resolves without it, to shrink the build/test environment.

### TD-035 — Generated/cache files tracked in git

**Status:** Resolved · **Evidence:** Runtime · **Stage:** 0

These generated files were removed from the index and ignore rules were added.
Yarn is now pinned through `packageManager` rather than a checked-in release
binary.

### TD-036 — `build.sh` backgrounds a `source` command

**Status:** Resolved · **Evidence:** Inspection · **Stage:** 0

`electron-app/build.sh` has `source .venv/bin/activate & source
.venv/Scripts/activate`, which backgrounds the first activation. Use the same
`||`/OS branch pattern as `build_deps.sh`.

### TD-037 — Broken shebangs in Python test scripts

**Status:** Resolved · **Evidence:** Inspection · **Stage:** 0

`builder/run_tests.sh` and `runner/run_tests.sh` begin with `#/usr/bin/env bash`
(missing `!`). They work only because the invoking shell falls back to reading
the file. Add the correct shebang and `set -euo pipefail`.

### TD-039 — Preload global typings omit APIs

**Status:** Resolved · **Evidence:** Inspection · **Stage:** 2

`electron-app/src/preload.ts` declares only `terminalAPI`, `displayAPI`,
`builderAPI`, `runnerAPI`, while it exposes `newmoduleAPI` and `settingsAPI`
too (`api.ts` declares all). Renderer code loses type safety for those APIs.
Import the shared types and declare all six.

**Resolution:** Preload now imports and declares all exposed APIs: terminal, display, builder, newmodule, settings, env and runtime.

### TD-043 — PTY created before app readiness; `HOME` assumption

**Status:** Resolved · **Evidence:** Inspection · **Stage:** 2

`electron-app/src/main.ts:10-17` spawns the shell at module load, before
`app.whenReady()`, and uses `cwd: process.env.HOME` (undefined on some Windows
setups). Move creation inside `whenReady`, fall back to `os.homedir()`, and
handle spawn failure.

### TD-044 — Dead code and magic strings in wizard

**Status:** Open · **Evidence:** Inspection · **Stage:** 2

`electron-app/src/newmodule.ts`: `zipFolder` computes `zipFilePath` but never
uses it and has unreachable `console.log`; `config.repo !== 'Zip file'` checks a
magic value never set; the temp dir is created then immediately removed. Simplify
and test the zip path.

### TD-045 — Duplicate graph-serialisation implementations

**Status:** Resolved · **Evidence:** Inspection · **Stage:** 3

`NodeMapEngine.GetModuleListJSON` and `getModuleListJSONFromNodes` duplicate
connector construction with subtly different conditions
(`getNodeInputPortCount` vs `getInPorts`). Consolidate into one tested
serialiser; add tests for groups, multiple ports and partial selections.

### TD-048 — Tests are CWD/network sensitive and partly commented out

**Status:** Resolved · **Evidence:** Runtime/Inspection · **Stage:** 0

Python tests require the component directory as CWD; remote-packaging tests
mock the network but the suite still assumes specific fixture layout.
`builder/builder/tests/test_local.py` contains only comments. Make paths
relative to test files (`pathlib.Path(__file__)`), mark network tests, and
remove or implement dead tests.

### TD-049 — Documentation duplication/drift

**Status:** Open · **Evidence:** Inspection · **Stage:** 0

`CONTRIBUTING.md` and `docs/CONTRIBUTING.md` are duplicates; the dev guide points
to `dev/` while the root guide is the richer document. Decide one canonical
source (include/symlink the other) and add this review set to the README.

### TD-050 — Quality gates are green by accident; platform gaps

**Status:** Open · **Evidence:** Runtime/CI · **Stage:** 0

- `madge` now analyses 120 files (TD-012); `electron-app` lint reports real findings.
- Main CI runs Python tests only on Ubuntu; the reusable Node job runs on Ubuntu.
- Post-build E2E runs on all three OSes but is heavy and only on PRs.
- No coverage threshold; no dependency/security scanning.
- Actions such as `actions/cache@v3` and `lychee-action@v1` are old.

Fix as part of Stage 0/2: make gates fail closed, add a lightweight OS matrix
for unit tests, and update actions.


**Resolution:** The duplicate legacy serialiser was removed with the v1 NodeMapEngine cleanup. Only the v2 scene serialiser remains.


**Progress (2026-12-12):** Nodemapper and Electron now expose `typecheck` scripts, all components run high/critical dependency audits, package version/licence consistency is checked, and the packaged smoke suite passed on Ubuntu, macOS and Windows from `feat/p0-relaunch`. A lightweight unit-test OS matrix and coverage thresholds remain follow-ups.

**Resolution:** The retired v1 post-build suite was deleted; remaining packaged smoke tests are cross-platform and run from the component directory.

---

## Upstream issue-derived items (TD-051–TD-069)

These entries are driven by the open issue/PR cross-check above. They are kept
separate from the code-inspection findings so that upstream intent and local
observations remain traceable.

### TD-051 — Config path assumed instead of read from Snakefile

**Status:** Archived · **Evidence:** Inspection/upstream #16 · **Stage:** 1

**Location:** `builder/builder/builder.py:58-76` (`_GetConfigFileinfo`);
`electron-app/src/web.ts:89-170` (TODO at `:103`).

**Problem:** Both the builder and the module loader derive the config location by
replacing `workflow/Snakefile` with `config/config.yaml`. Modules that declare a
different `configfile:` path are misread. A `getConfigFilenameFromSnakefile`
helper already exists but is only used for the config-file picker.

**Fix:** Read the Snakefile first, parse `configfile:`, resolve it relative to
the module root, and thread that path through builder/config/UI. Add fixtures
for `config/config.yaml`, `config/custom.yaml` and nested paths.

### TD-052 — Hierarchical node dependency checks always pass

**Status:** Resolved · **Evidence:** Inspection/upstream #103 · **Stage:** 1

**Location:** `runner/runner/snakemake_runner/snakefile.py:318-354`;
`nodemapper/src/NodeMap/scene/NodeMapEngine.tsx:73-92`.

**Problem:** `CheckNodeDependencies` builds with `expand=True` and then takes
`model.nodes[0]` as the target. Expanding a hierarchical module removes the
parent node, so the code inspects a submodule (or an unrelated first node).
The target port namespaces then no longer correspond to the selected node, and
the check can report `ok` vacuously. The UI also builds a partial graph from
immediate inputs only.

**Fix:** Resolve the target by name before expansion, or keep an explicit
target reference through expansion; validate that its orphan ports are resolved.
Add a hierarchical-module dependency test that fails when an input is missing.

### TD-053 — Docstrings lost when hierarchical modules expand

**Status:** Archived · **Evidence:** Inspection/upstream #164 · **Stage:** 3

**Location:** `electron-app/src/web.ts:137-191`;
`nodemapper/src/NodeMap/scene/NodeMapEngine.tsx:222-300`.

**Problem:** Docstrings are fetched for top-level modules only; expansion copies
`config`/`snakefile` into subnodes but not `docstring`. Opening an expanded
submodule shows an empty docstring. A hierarchical module itself has multiple
docstrings, so the UI needs a per-submodule docs affordance or an aggregated
view.

**Fix:** Preserve `docstring` on every expanded node; add a docs icon/popover per
subnode and a composite summary. Cache docs by pinned revision.

### TD-054 — Unconnected input namespaces can remain dangling

**Status:** Resolved · **Evidence:** Inspection/upstream #308 · **Stage:** 1

**Location:** `builder/builder/builder.py:611-664` (`AddConnector`), `:691-759`
(orphan exposure), `:269-313` (config construction).

**Problem:** A module with multiple input ports keeps each port’s original
namespace when only some ports are connected. If a stale namespace happens to
equal a rule name, it is treated as connected; otherwise it is exposed as a
parent input. This produces unintended linkages and makes “optional override”
ports awkward.

**Fix:** Normalise unconnected namespaces to an explicit empty/sentinel value;
model optional ports distinctly; expose only genuine orphans. Add tests for the
two-port `data`/`config` example in the issue.

### TD-055 — Local repository entries are not reliably retained

**Status:** Resolved · **Evidence:** Upstream #397 · **Stage:** 1

**Location:** `nodemapper/src/gui/Settings/RepoOptions.tsx`;
`nodemapper/src/redux/middleware/settings.ts`; `electron-app/src/handles.ts:408-420`.

**Problem:** A user on 0.4.2 reports that adding a valid local folder to the
repository list appears to work but is omitted/reset afterwards. The UI creates
new rows with `type: ''`, allows folder selection before the type is set, and
persists only on Settings unmount. The exact failure needs reproduction on the
current build.

**Fix:** Give new rows an explicit default type, validate the repo path before
accepting it, persist on every repository mutation (debounced), and reload from
store without clobbering in-flight edits. Add a restart round-trip E2E test for
local and GitHub repositories.

**Resolution:** Repository mutations now persist immediately through the settings middleware, with a unit test for the write payload and a packaged store round-trip test. New rows default to `local` and continue to be validated by repository loading.

### TD-056 — No module versioning, lockfile or update flow

**Status:** Open · **Evidence:** Upstream #388 · **Stage:** 4

**Location:** `electron-app/src/web.ts:424-457` (commit pinning);
`builder/builder/builder.py:387-526` (remote packaging).

**Problem:** Module listings pin the latest `main` commit, but there is no
project lockfile recording exact module revisions, no update/diff flow, and no
semver/tag policy. Rebuilding later can silently select a different commit for
newly added modules while old builds remain pinned only in the saved scene.

**Fix:** Introduce a v2 repository manifest (`grapevne.repo.yaml`), per-module
`module.yaml` with version metadata, a workflow lockfile (module → repo, ref,
commit, content/config hash), a module cache, an update/check command, and UI
affordances for branch/tag/commit selection. Keep the commit-pinned default.

**Progress (2026-12-12):** multi-repository resolution, per-module lockfile
provenance and online-only publish validation are implemented. The lockfile now
records the resolved repository, source ref, commit and content/config hashes
for every module, including flattened composite modules. Remaining work is the
update/diff flow and explicit branch/tag/commit selection in the UI.

### TD-057 — Snakemake version drift and plugin pinning

**Status:** Resolved · **Evidence:** Upstream #399, TD-027, ADR-0010 · **Stage:** 2/4

**Location:** `runner/pyproject.toml` (`snakemake<9`);
`runner/.../snakefile.py:37-63`; `core/src/execute.ts` (external CLI adapter).

**Problem:** The legacy runner depended on Snakemake 8 internals and unbounded
storage plugin versions. The shipped application no longer packages a Python
sidecar, but an externally provisioned runtime or an arbitrary `snakemake` on
`PATH` could still drift from the generated workflow contract.

**Resolution:** The application no longer packages the Python runner or
Snakemake 8. It spawns the pinned external `snakemake` CLI through the execution
adapter. CI installs Snakemake 9.27.2, builds the flat and composite v2 scenes,
runs `--lint`, and executes both workflows. The application provisions a pinned
Snakemake 9.27.2 environment from bundled micromamba, and exported workflows now
bootstrap the same version through a local conda/mamba environment before
launching the master Snakefile. A dedicated CI job exercises that exported
bootstrap path. v7/v8 fallbacks are unsupported (ADR-0010).

### TD-058 — Windows multi-module E2E tests are skipped

**Status:** Resolved · **Evidence:** Upstream #356, TD-050 · **Stage:** 2

**Location:** retired `electron-app/postbuild_tests/modules.test.ts` (deleted).

**Problem:** The legacy multi-module connection tests were skipped on Windows
because the generated connector element was missing, leaving stray ports.

**Resolution:** The v1 post-build suite is retired and no longer run. The
packaged smoke test is cross-platform; full v2 E2E coverage is tracked by TD-074.

### TD-059 — Intermittent PR test failures

**Status:** Open · **Evidence:** Upstream #265 · **Stage:** 0

**Location:** `.github/workflows/*`; `electron-app/postbuild_tests/*`.

**Problem:** Historical CI runs fail intermittently and pass on retry (e.g.
macOS build/test). Root cause was never recorded. Retries hide flakiness and
lengthen feedback.

**Fix:** Capture logs/artifacts on failure, quarantine flaky tests with an owner,
remove blanket retries, and track failure rates. Start with the post-build E2E
suite.

### TD-060 — Renaming the macOS app can break launching

**Status:** Open · **Evidence:** Upstream #157 (needs retest) · **Stage:** 3

**Location:** `electron-app/src/main.ts`; `forge.config.ts`;
`run_postbuild_tests.sh`.

**Problem:** The issue reports `permission denied` when the `.app` bundle is
renamed from `GRAPEVNE.app` (0.2.1). The packaged sidecar/terminal paths should
be derived from Electron resources, not the bundle name; the old report needs
reproduction on Electron 37.

**Fix:** Audit all path derivation (`process.resourcesPath`, app name, cwd), add
an integration test that launches a renamed bundle, and document the supported
installation layout.

### TD-061 — Hierarchical leaf target mapping raises `NotImplementedError`

**Status:** Archived · **Evidence:** Upstream fork#13, TD-004 · **Stage:** 1

**Location:** `electron-app/src/pyrunner/pyrunner.py:83-110`;
`builder/builder/builder.py:879-897` (`LookupRuleName`).

**Problem:** When a module containing submodules is the only leaf, targets are
looked up after expansion; the parent name no longer exists, so the code raises
`NotImplementedError`. Groups/hierarchical leaves therefore cannot be run
targets even after the group-node build crash is fixed.

**Fix:** Resolve targets before expansion or keep a mapping from original leaf
names to the post-expansion terminal rule(s). Test single- and multi-leaf
hierarchical workflows.

### TD-062 — No direct JSON Schema support; bespoke config metadata

**Status:** Open · **Evidence:** Upstream #421 · **Stage:** 3

**Location:** `builder/builder.py` (`ports`, `namespace`, `params` handling);
`nodemapper` parameter/editor components.

**Problem:** GRAPEVNE currently encodes ports, namespaces and parameter hints in
custom `config.yaml` keys. Snakemake supports JSON Schema validation and
UI-widget hints (`x-` extensions). The bespoke format duplicates validation and
limits interoperability.

**Fix (approved):** Adopt a versioned JSON Schema v2 for module config,
repository metadata and scenes (with `x-grapevne` extensions for ports/widgets),
generate validation and UI forms from it, and support v1 only through a
best-effort one-way converter. Module repositories may be redesigned around
`grapevne.repo.yaml` + `module.yaml`; this is a core part of
`MIGRATION_PATH.md`.

### TD-063 — No extendable inputs or editable key-value parameters

**Status:** Open · **Evidence:** Upstream #213, #278 · **Stage:** 4

**Location:** `nodemapper/src/gui/Builder/components/NodeInfo/ParameterList.tsx`,
module-editor input components; config model.

**Problem:** Users cannot add an arbitrary number of file inputs or edit nested
key-value pairs. Current UI handles fixed ports and lists of strings only.

**Fix:** Add a schema/UI type for repeatable inputs and key-value structures,
with explicit serialisation (`[]` vs `[{}]` vs `{}` semantics) and migration for
existing configs.

### TD-064 — No foreign workflow-system support

**Status:** Open · **Evidence:** Upstream #290 · **Stage:** 5

**Problem:** Only Snakemake is supported. The issue proposes Nextflow via
Snakemake’s `handover` directive or a separate backend.

**Fix:** Introduce an execution-backend interface (build/validate/run/status)
and implement Snakemake first; evaluate `handover` for foreign WMS rather than a
parallel orchestrator.

### TD-065 — No workflow progress dashboard

**Status:** Open · **Evidence:** Upstream #111, #255 · **Stage:** 5

**Problem:** The UI receives streamed stdout/stderr, but there is no structured
run state (queued/running/succeeded/failed per module), no history, and no
cancellation. `runner/jobstatus` is currently a tokenisation call, not status.

**Fix:** Emit structured run events from the execution adapter (job started/
finished/error), persist them locally, and add a run dashboard. Keep log
streaming as the low-level fallback.

### TD-066 — No embedded file browser

**Status:** Open · **Evidence:** Upstream #306 · **Stage:** 5

**Problem:** Users must use OS dialogs; there is no in-app navigation of module
repositories/results.

**Fix:** Add a read-only repository/results browser once the module model and
file APIs are typed (Stage 2). Avoid coupling it to filesystem paths exposed
directly from the renderer.

### TD-067 — Governance, DPG, survey and example-pipeline backlog

**Status:** Open · **Evidence:** Upstream #277, #257, #97, #254, #6 · **Stage:** 0

**Problem:** Open non-code items include CLA/DCO policy, Digital Public Good
registration, a workshop feedback survey, and 2–3 supported example pipelines.
They affect contributor onboarding and project credibility but are not in the
defect path.

**Fix:** Assign an owner and milestone. For code-adjacent work, keep example
pipelines in `vneyard` and link them from `docs/`; do not add large binary
fixtures to this repository.

### TD-068 — Security dependency PRs are unreviewed/unmerged

**Status:** In progress · **Evidence:** Upstream PRs #411–#433 · **Stage:** 0

**Problem:** Fifteen open bot PRs have no checks/review. Several contain security
fixes: `node-forge` (HIGH ASN.1 issues, CVE-2025-12816), `js-yaml` (prototype
pollution in merge), `axios` (DoS via `__proto__`), `lodash` (prototype
pollution), `webpack` (HttpUriPlugin information bypass), `tar`/`tar-fs`
(sanitisation). Others are routine or obsolete (`#418` proposes Electron 35
while main uses 37).

**Fix:** Triage into “cherry-pick into the development fork”, “rebase”, “supersede/close”.
Do not merge upstream during the reset. Enable dependency checks so bot PRs run
CI. Do not cherry-pick `.yarn/install-state.gz` changes (TD-035). Add a
lockfile/audit job.

**Progress (2026-12-12):** Origin dependencies were refreshed directly: axios, ajv, Babel, Storybook and webpack-dev-server are at fixed versions with no high/critical audit findings. Upstream bot PRs remain frozen and should be closed as superseded at cutover.

### TD-069 — Stale conflicting Node22win PR #19

**Status:** Open · **Evidence:** Origin PR #19 (conflicting) · **Stage:** 0

**Problem:** The PR is conflicting, has no description/checks, and touches 50+
files. Several changes (MUI `slotProps`, datagrid selection IDs, Node 22 CI)
are already present on `main`; others may still be useful (workflow matrix,
`RepoOptions` fixes). Leaving it open obscures the real backlog.

**Fix:** Diff the branch against `main`, port any unique fixes as small PRs, and
close the stale PR with a note. Do not merge it wholesale.

### TD-070 — Dormant `grapevne` dependency and runtime `pip install`

**Status:** Resolved · **Evidence:** Maintainer report + Inspection · **Stage:** 0/1

**Location:** `builder/pyproject.toml`, `runner/pyproject.toml` (legacy,
not shipped); `builder/builder/grapevne_helper.py`;
`builder/builder/builder.py`; `runner/.../snakefile.py`.

**Problem:** The external `grapevne` package was previously treated as dormant for planning.
It supplies core `Module`/`Port`/`Snakefile` definitions and an injected helper
that **bootstraps `pip` and installs/upgrades `grapevne` from PyPI at workflow
runtime**. That is a reproducibility and supply-chain risk, and an unmaintained
upstream cannot be relied on for schema/API fixes. A future refresh of
`grapevne` may change the contract.

**Resolution:** The v2 core owns the contract and generates workflows with the
dependency-free `runtime/grapevne_helper.py`; it does not import or install
`grapevne`. The legacy Python packages still reference it for historical tests,
but they are no longer shipped, and the obsolete packaged
`electron-app/resources/grapevne_helper.py` bootstrap has been removed. A
generated-workflow test asserts the helper is copied and no runtime install is
performed. `kraemer-lab/grapevne-py` was archived on 2026-12-14; its PyPI
releases remain available for historical installs only and are unsupported.

### TD-071 — No declared support/deprecation policy for a no-user reset

**Status:** Decided · **Evidence:** Maintainer decision · **Stage:** 0

**Decision (2026-12-10):**

- **Node-first reset:** move the application core to TypeScript/Node and make
  the desktop UI one client; Python remains only for Snakemake execution.
- **v2 only:** schema/scene/module-repository v2 is the only supported format;
  v1 is unsupported (ADR-0009).
- **Module repositories may be redesigned** for v2; the old
  `workflows/<org>/<type>/<module>` layout is not a permanent contract.
- **Snakemake 9.27.2 is the pinned runtime; v7/v8 are unsupported.** Upgrades
  are deliberate release changes with a full validation pass.
- Target release is **0.5.0**, not an indefinite in-place
  compatibility line and not `1.0.0`.
- Development/testing run on the development fork; validated changes are merged
  into canonical upstream through pull requests.
- Old releases remain available; no commitment to run pre-0.4 artifacts beyond
  the converter.

**Follow-up:** policy recorded in `AGENTS.md`/`MIGRATION_PATH.md` and
[`adr/`](adr/README.md); RFC drafts are in [`rfc/`](rfc/README.md). Remove
obsolete compatibility branches once the converter is tested and the RFCs are
accepted.

### TD-072 — Remove the legacy Python application sidecar

**Status:** Resolved · **Evidence:** Inspection/decision · **Stage:** 3

**Location:** `builder/`, `runner/`, `electron-app/src/pyrunner*`,
`electron-app/build_deps.sh`.

**Problem:** The app shipped the legacy Python builder/runner and a PyInstaller
`pyrunner` sidecar. The sidecar was one-shot, stdout-based, imported Snakemake
on every builder query, and dragged in native/plugin packaging failures.

**Resolution:** The Electron app now calls the TypeScript core directly, runs
Snakemake through the CLI adapter, resolves folder/Git/build queries in Node, and
packages no Python application code. `builder/` and `runner/` remain in the repo
for history/tests only; `electron-app/pyproject.toml`, `uv.lock`, `pyrunner` and
the PyInstaller build steps were removed. `./build.sh` succeeds without Python
application dependencies.

**Tests:** core tests; Electron build/unit tests; packaged-app smoke test; check
that the packaged app contains no `pyrunner`/PyInstaller binary.

### TD-073 — V2-native editing, wizard and legacy scene import

**Status:** Resolved · **Evidence:** Inspection (migration blocker) · **Stage:** 3

**Location:** `nodemapper/src/gui/Builder/components/Flow/Flow.tsx`,
`nodemapper/src/NodeMap/scene/NodeMapEngine.tsx`,
`nodemapper/src/redux/middleware/builder.ts`,
`electron-app/src/web.ts`, `electron-app/src/handles.ts`.

**Problem:** Local and remote v2 discovery, core build, Node Snakemake
build-and-run, remote fetch/cache, lockfiles and v2 scene save/load now work.
The graph and parameter editor use the v2 descriptor (`ports`, `outputs`,
`config.config` values), and legacy scenes are matched against the loaded v2
module list during import. The editor/link UI and packaged E2E coverage still
need polish.

**Resolution:** The graph and parameter editor use v2 descriptors directly;
the module wizard generates v2 `module.yaml`/config/Snakefile and updates the
repository manifest; legacy scenes are matched against the loaded v2 module list
and imported with their params overlaid. Packaged E2E coverage is tracked
separately in TD-074.

**Tests:** local/remote v2 repository discovery; remote fetch/cache/commit
resolution; v2 scene save/load round-trip; core package schema/runtime
resolution; build parity for flat/composite scenes; packaged app has no Python
application process.

### TD-074 — Packaged v2 E2E coverage

**Status:** Resolved · **Evidence:** Inspection · **Stage:** 3

**Location:** `electron-app/postbuild_tests/`, `electron-app/package.json`,
`.github/workflows/postbuildchecks.yml`.

**Problem:** The original Selenium suite exercises v1 modules and the removed
Python sidecar. It cannot run against the v2-only application. The current
post-build job verifies the default remote repository, module list, a v2
workflow build and a connected multi-module build-and-run.

**Resolution:** The packaged suite now verifies the remote module list, a source
workflow build, a connected multi-module build-and-run, and v2 scene save/load
round-trip. The legacy v1 suite remains archived but is not run.

**Tests:** packaged app builds; remote v2 module list loads; v2 build and scene
round-trip succeed.

### TD-075 — Deferred major dependency upgrades

**Status:** Open · **Evidence:** Upgrade review · **Stage:** 0

**Location:** `electron-app/package.json`, `nodemapper/package.json`,
`core/package.json`.

**Problem:** The safe toolchain upgrade moved the app to Node 24 LTS, Yarn
4.19.0, Electron 45, React 19.3 and current minor releases. Several majors were
deliberately deferred because they need migration work. Following the 0.5.1
dependency refresh, the completed majors are Electron 45/Forge 8, MUI Material
and MUI X v9, Storybook 11, `react-resizable-panels` 4, `@eslint/compat` 2 and
`webpack-dev-server` 6. The remaining deferred upgrades are:

- TypeScript 6/7 and `ts-loader` 10 (stricter tsconfig/type work; ts-loader 10
  requires TypeScript 7.1+),
- `@types/node` 26 (the project remains on Node 24 types),
- Babel 8 (requires an aligned migration of core, presets, parser and Jest
  tooling),
- ESLint 10 and its config migration (currently blocked by the React Hooks
  plugin compatibility),
- React Flow 12 (dedicated UI migration with regression checks).

**Fix:** Upgrade one group at a time behind the existing build, test and
packaged smoke gates. Do not combine them with a release cut.

---

### TD-076 — Dengue v1 workflow port to v2

**Status:** In progress · **Evidence:** Native v2 port · **Stage:** 4

**Problem:** The real-world Dengue workflow in `kraemer-lab/vneyard` used the
retired v1 helper, repository layout and scene format. It could not demonstrate
that the v2 reset was feature-complete.

**Progress (2026-12-13):** 44 Dengue/Utility modules were ported to native v2 in
`kraemer-lab/grapevne-modules`, together with DTA, public-data DTA and HyPhy
scenes. The port includes module targets, module-relative resource/script
helpers, checkpoint namespacing, modernised conda environments and date-safe
metadata cleaning. The DTA public scene completed a full 105-step run (48 minutes on one core,
public GenBank data plus the synthetic GISAID-format fixture), producing Auspice
JSON, transmission-lineage tables and movement plots. HelloWorld and
TutorialBuilder run end-to-end; exported archives include runnable scripts and
environment metadata.

**Remaining:** complete a real GISAID DTA run when data is available, complete an
overnight HyPhy acceptance run, and refresh the remaining UI screenshots.

---

### TD-077 — Terminal exit race aborts Electron on quit

**Status:** Resolved · **Evidence:** Reproduction + packaged smoke · **Stage:** 0

**Problem:** `before-quit` killed the node-pty shell and allowed Electron to
exit in the same turn. node-pty's native exit watcher uses a N-API thread-safe
function, and if Electron tore down while that watcher was still active the
process aborted on macOS with
`libc++abi: terminating due to uncaught exception of type Napi::Error`. On
other runs the same race could leave the app hanging on quit.

**Resolution:** `before-quit` now prevents the first quit, disposes terminal
listeners, kills the shell and waits for the pty `onExit` callback (bounded by a
two-second timeout) before quitting again. `run_postbuild_tests.sh` now waits
for the packaged app process and fails if it exits non-zero, so shutdown crashes
are caught by the packaged smoke gate.

## Appendix: open backlog snapshot (2026-12-10)

### Upstream issues (`kraemer-lab/GRAPEVNE`)

| # | Title | Opened | Register |
| --- | --- | --- | --- |
| 421 | Implement direct support for json schema | 2025-10-22 | TD-062 |
| 399 | Consider support for Snakemake v7 / v8 / v9 | 2025-04-08 | TD-057 |
| 397 | [BUG]: Cannot load local folder in the repository list | 2025-04-07 | TD-055 |
| 388 | Module versioning | 2025-01-31 | TD-056 |
| 356 | [BUG]: Multi-module tests skip on Windows | 2024-09-13 | TD-058 |
| 308 | Input namespaces can be left dangling when unconnected | 2024-07-24 | TD-054 |
| 306 | Embedded file browser | 2024-07-24 | TD-066 |
| 291 | [EPIC] V1 Launch | 2024-07-03 | TD-051–054 |
| 290 | Support foreign workflow systems | 2024-07-03 | TD-064 |
| 278 | Support for editable key-value pairs | 2024-06-27 | TD-063 |
| 277 | Contributor License Agreements (CLAs) | 2024-06-26 | TD-067 |
| 265 | [BUG]: Test during PRs can fail intermittently | 2024-06-11 | TD-059 |
| 257 | Register GRAPEVNE as a Digital Public Good | 2024-05-15 | TD-067 |
| 255 | Workflow central dashboard | 2024-05-08 | TD-065 |
| 254 | [STORY] Additional workflows that will be supported | 2024-05-08 | TD-067 |
| 213 | Extendable input params | 2024-02-12 | TD-063 |
| 164 | [BUG]: Docstrings don't display on expanded modules | 2023-11-13 | TD-053 |
| 157 | GRAPEVNE.app fails to launch if the file is renamed (MacOS) | 2023-11-08 | TD-060 |
| 111 | Dashboard to monitor progress of running workflows | 2023-09-15 | TD-065 |
| 103 | [BUG]: Node validation checks always pass on hierarchical modules | 2023-09-07 | TD-052 |
| 97 | Design feedback questionnaire for use in future workshops | 2023-09-07 | TD-067 |
| 16 | Read config filename from workflow rather than assuming the default location | 2023-06-06 | TD-051 |

### Upstream pull requests (`kraemer-lab/GRAPEVNE`)

| # | Title | Created | Branch |
| --- | --- | --- | --- |
| 433 | Bump axios from 1.13.1 to 1.13.5 in /nodemapper | 2026-02-11 | dependabot/npm_and_yarn/nodemapper/axios-1.13.5 |
| 432 | Bump axios from 1.13.1 to 1.13.5 in /electron-app | 2026-02-11 | dependabot/npm_and_yarn/electron-app/axios-1.13.5 |
| 431 | Bump webpack from 5.102.1 to 5.104.1 in /electron-app | 2026-02-07 | dependabot/npm_and_yarn/electron-app/webpack-5.104.1 |
| 430 | Bump webpack from 5.102.1 to 5.104.1 in /nodemapper | 2026-02-07 | dependabot/npm_and_yarn/nodemapper/webpack-5.104.1 |
| 429 | Bump tar from 7.4.3 to 7.5.7 in /nodemapper | 2026-01-29 | dependabot/npm_and_yarn/nodemapper/tar-7.5.7 |
| 428 | Bump lodash from 4.17.21 to 4.17.23 in /nodemapper | 2026-01-22 | dependabot/npm_and_yarn/nodemapper/lodash-4.17.23 |
| 425 | Bump storybook from 9.1.16 to 9.1.17 in /nodemapper | 2026-01-15 | dependabot/npm_and_yarn/nodemapper/storybook-9.1.17 |
| 423 | Bump node-forge from 1.3.1 to 1.3.2 in /nodemapper | 2025-11-27 | dependabot/npm_and_yarn/nodemapper/node-forge-1.3.2 |
| 422 | Bump js-yaml from 4.1.0 to 4.1.1 in /electron-app | 2025-11-14 | dependabot/npm_and_yarn/electron-app/js-yaml-4.1.1 |
| 420 | Bump tar-fs from 2.1.3 to 2.1.4 in /nodemapper | 2025-09-26 | dependabot/npm_and_yarn/nodemapper/tar-fs-2.1.4 |
| 418 | Bump electron from 31.3.1 to 35.7.5 in /electron-app | 2025-09-04 | dependabot/npm_and_yarn/electron-app/electron-35.7.5 |
| 417 | Bump form-data from 4.0.0 to 4.0.4 in /nodemapper | 2025-09-03 | dependabot/npm_and_yarn/nodemapper/form-data-4.0.4 |
| 413 | Bump lycheeverse/lychee-action from 1 to 2.0.2 in /.github/workflows | 2025-08-28 | dependabot/github_actions/dot-github/workflows/lycheeverse/lychee-action-2.0.2 |
| 412 | [pre-commit.ci] pre-commit autoupdate | 2025-08-11 | pre-commit-ci-update-config |
| 411 | Bump tmp from 0.2.3 to 0.2.4 in /electron-app | 2025-08-06 | dependabot/npm_and_yarn/electron-app/tmp-0.2.4 |

### Development fork issues/PR

| # | Type | Title | Register |
| --- | --- | --- | --- |
| 13 | Issue | [BUG]: NotImplementedError: Cannot determine target rulenames for module containing sub-modules | TD-061 |
| 6 | Issue | Develop pipelines and support docs | TD-067 |
| 19 | PR | Node22win (conflicting, stale) | TD-069 |
