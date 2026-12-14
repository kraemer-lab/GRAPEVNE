# RFC-0001 — Contract v2

- **Status:** Accepted (2026-12-10)
- **Date:** 2026-12-10
- **Decision record:** [`../MIGRATION_PATH.md`](../MIGRATION_PATH.md) §0
- **Related:** [`0002-module-repository-v2.md`](0002-module-repository-v2.md),
  [`0003-core-cli-service.md`](0003-core-cli-service.md)

## 1. Summary

Define the v2 contract for modules, scenes, locks and repository metadata. v2 is
the **only supported write format**. v1 is read only by a best-effort one-way
converter. The contract is owned by this repository; `grapevne` is an optional
adapter.

## 2. Goals

- One schema source for Python, TypeScript and UI forms.
- Separate **module metadata** (ports, version, entrypoint) from **config values**
  (params).
- Explicit config/entry-point paths instead of assuming `workflow/Snakefile` and
  `config/config.yaml`.
- Optional and repeatable input ports.
- Reproducible builds through a lockfile.
- No runtime package installation in generated workflows.

## 3. Non-goals

- Supporting v1 as a writable format.
- Preserving the old `workflows/<org>/<type>/<module>` layout.
- Supporting Snakemake v7.
- A general-purpose workflow language; Snakemake remains the execution target.

## 4. Schema artifacts

Target files under `schema/`:

| File | Purpose |
| --- | --- |
| `module.schema.json` | `module.yaml` metadata |
| `config.schema.json` | Optional parameter schema convention (usually per-module) |
| `scene.schema.json` | Saved builder scene |
| `lock.schema.json` | `grapevne.lock.json` |
| `repo.schema.json` | `grapevne.repo.yaml` repository manifest |
| `generated/` | Generated TS/Python bindings (gitignored) |

The published `$id`/`$schema` URI is a placeholder until the schema is hosted.
Examples use `https://grapevne.org/schema/v2/...`.

## 5. Module metadata (`module.yaml`)

```yaml
schema_version: 2
kind: module
name: copy_run
title: Copy run
version: 1.0.0
description: Copy an input file into the result namespace.

ports:
  - ref: in
    label: Input
    description: File to copy.
    optional: false
    multiple: false
  - ref: config
    label: Override config
    optional: true
    multiple: false

outputs:
  - ref: out
    namespace: out
    label: Result

params:
  schema: params.schema.json
  defaults: config/config.yaml

entrypoint: workflow/Snakefile
environment: workflow/envs/env.yaml   # optional
scene: scene.json                     # optional; composite module
resources:                            # optional
  - resources/
scripts:                              # optional
  - workflow/scripts/
tests:                                # optional
  - tests/
compatibility:
  snakemake: ">=9,<10"                # advisory; core enforces supported range
  grapevne: ">=2,<3"                  # optional adapter metadata
```

A composite module declares `scene` and maps its boundary ports/outputs to
internal scene nodes:

```yaml
schema_version: 2
kind: module
name: pipeline
title: Pipeline
version: 1.0.0
scene: scene.json
ports:
  - ref: in
    label: Input
    mapping: { node: copy, port: in }
outputs:
  - ref: out
    namespace: out
    mapping: { node: copy }
entrypoint: workflow/Snakefile
```

The embedded `scene.json` uses the normal v2 scene contract. Every composite
port requires a `mapping`; exactly one output with a mapping is supported in
`0.5.0`. Internal config paths are resolved relative to the embedded scene.

### 5.1 Required fields

- `schema_version` (must be `2`)
- `kind` (must be `module`)
- `name` (stable identifier)
- `title`
- `version` (semver)
- `entrypoint`
- at least one output namespace (initial core supports one active output)

### 5.2 Names and uniqueness

- `name` matches `[a-z][a-z0-9_]*`.
- Port `ref` values are unique within a module.
- Output namespaces are unique and non-empty.
- Repository paths are explicit; no implicit `config/config.yaml`.

### 5.3 Port semantics

| Field | Meaning |
| --- | --- |
| `ref` | Stable port key used by connectors and the UI. |
| `label` | Human-readable label. |
| `optional` | If true, an unconnected port is passed as an explicit empty value; it does not become a parent input. |
| `multiple` | If true, the port accepts a list of upstream namespaces/files. |
| `description` | Tooltip/docs. |

Unconnected **required** ports are exposed as composite-module inputs.
Unconnected **optional** ports remain empty/sentinel and do not dangle. This
resolves the #308 class of bugs.

### 5.4 Outputs

Initial v2 supports one active output namespace per module. The list form keeps
the door open for multiple outputs; `0.5.0` validates exactly one active output.
The composite builder uses that namespace for downstream links.

### 5.5 Compatibility metadata

`compatibility` is advisory for discovery and UI warnings. The core enforces the
actual supported Snakemake range. `grapevne` metadata is only meaningful if the
optional adapter is enabled.

## 6. Config values (`config/config.yaml`)

Config files contain **values only**:

```yaml
threshold: 0.5
reference: data/ref.fa
```

No `ports`, `namespace`, `input_namespace` or `params` metadata. Validation and
UI hints come from the params schema.

### 6.1 Params schema

`params.schema.json` is a JSON Schema for the values file. It may include
`x-grapevne-ui` hints:

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "type": "object",
  "properties": {
    "threshold": {
      "type": "number",
      "minimum": 0,
      "maximum": 1,
      "x-grapevne-ui": { "widget": "slider" }
    },
    "reference": {
      "type": "string",
      "x-grapevne-ui": { "widget": "file" }
    }
  },
  "required": ["threshold", "reference"],
  "additionalProperties": false
}
```

Supported initial widgets: `text`, `textarea`, `number`, `slider`, `boolean`,
`select`, `file`, `folder`, `list`, `key-value`. Unknown widgets fall back to
text/JSON editing.

### 6.2 Runtime boundary helper

The build injects a reserved `gvne` block into each module's runtime config:

```yaml
gvne:
  inputs:
    in: touch
  outputs:
    out: copy_run
  namespace: copy_run
```

Module authors use a tiny, dependency-free helper (`runtime/grapevne_helper.py`)
copied into the generated workflow:

```python
configfile: "config/config.yaml"
from grapevne_helper import Grapevne
gv = Grapevne(config)

rule copy:
    input: gv.input("in", "data.csv")
    output: gv.output("out", "data.csv")
    params: threshold = gv.param("threshold", 0.5)
```

Rules:

- No `grapevne` import or runtime `pip install`.
- `gv.input` returns `None` for an unconnected optional port.
- `gv.output` maps the module output ref to its generated namespace.
- `gv.param` reads top-level config values; defaults are optional.
- Standalone runs fall back to `results/<port>/...` and `results/<output>/...`.

## 7. Scene v2

```json
{
  "schema_version": 2,
  "lockfile": "grapevne.lock.json",
  "nodes": [
    {
      "id": "n0",
      "type": "module",
      "name": "Copy run",
      "source": {
        "type": "github",
        "repo": "kraemer-lab/vneyard",
        "manifest_version": 2,
        "path": "modules/Tutorial/copy_run",
        "ref": { "kind": "commit", "value": "<sha>" }
      },
      "config": "config/copy_run.yaml",
      "position": { "x": 0, "y": 0 }
    }
  ],
  "edges": [],
  "groups": []
}
```

- `source.ref.kind` is `branch`, `tag` or `commit`; the lockfile records the
  resolved commit.
- `config` points at a scene-local values file, not the module repository.
- Groups become first-class scene objects; they are not sent as backend modules.
- v1 scenes are converted by the migration tool; the v2 runtime does not accept
  the old descriptor shape.

## 8. Lockfile v1

```json
{
  "lockfile_version": 1,
  "tool_version": "0.5.0",
  "schema_version": 2,
  "modules": [
    {
      "name": "Copy run",
      "repo": "kraemer-lab/vneyard",
      "manifest_version": 2,
      "path": "modules/Tutorial/copy_run",
      "ref": "main",
      "commit": "<sha>",
      "module_version": "1.0.0",
      "config_sha256": "<hash>",
      "content_sha256": "<hash>"
    }
  ]
}
```

Rules:

- Builds use the locked commit and content hash.
- A missing lockfile resolves once and writes one (with a warning).
- Drift is explicit: update/re-resolve is a user action.
- The lockfile never contains secrets.

## 9. Validation rules

A v2 document is valid when:

1. `schema_version == 2` and the document matches its schema.
2. Module/port/output identifiers are unique and well-formed.
3. `entrypoint` and optional `environment` paths exist inside the module.
4. Params validate against the declared schema.
5. Required port namespaces resolve or are exposed as composite inputs.
6. Optional unconnected ports remain explicit empty values.
7. No runtime package installation is required by the generated workflow.
8. Unknown top-level keys are rejected except `x-*` extension keys.

## 10. v1 conversion

`gvne migrate` is a best-effort, one-way tool:

- Detect old `config.yaml` with `ports`/`input_namespace`/`namespace`/`params`.
- Move graph metadata into `module.yaml`.
- Move parameter values into `config/config.yaml`.
- Generate an initial `params.schema.json` from value types (no UI hints).
- Detect the old repository layout and write the v2 manifest.
- Refuse to overwrite unless `--force`; write a report of lossy conversions.
- Never convert generated workflows or build artifacts; they are disposable.

## 11. Compatibility policy

- v2 is the only writable format.
- v1 is import-only and may remain best-effort.
- Old scenes/configs are not part of the runtime contract after migration.
- The legacy application remains available under the `legacy-pre-reset` tag.

## 12. Acceptance criteria

- [ ] `schema/module.schema.json`, `scene.schema.json`, `repo.schema.json` and
      `lock.schema.json` exist and validate fixtures.
- [ ] A v2 module builds through the core CLI with no v1 metadata.
- [ ] Optional/multiple ports behave as specified.
- [ ] A v1 fixture converts and builds; lossy fields are reported.
- [ ] Generated workflows contain no `pip install`/runtime package install.
- [ ] Generated TypeScript/Python types are reproducible from the schema.

## 13. Open questions

1. Schema hosting URI/domain and whether to publish generated bindings.
2. Whether `outputs` should remain a list for 0.5.0 or be validated as exactly
   one.
3. Whether scene-local config values are one file per node or a single scene
   config map.
4. Whether `compatibility.grapevne` should exist at all; it may imply a
   dependency we no longer want.
