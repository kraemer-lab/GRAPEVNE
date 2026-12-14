# RFC-0002 — Module Repository v2

- **Status:** Accepted (2026-12-10)
- **Date:** 2026-12-10
- **Decision record:** [`../MIGRATION_PATH.md`](../MIGRATION_PATH.md) §0
- **Related:** [`0001-contract-v2.md`](0001-contract-v2.md),
  [`0003-core-cli-service.md`](0003-core-cli-service.md)

## 1. Summary

Redesign module repositories around an explicit manifest, per-module metadata and
plain config values. Repositories are **redesignable**: the old
`workflows/<org>/<type>/<module>` layout is import-only. `vneyard` may be
migrated or replaced.

## 2. Goals

- Fast, deterministic module discovery without crawling GitHub directories.
- Clear separation of metadata, config values and workflow code.
- Explicit entrypoint/config/environment paths.
- Per-module version/compatibility metadata.
- Lockfile-friendly content hashes.
- One-way migration from existing repositories.

## 3. Non-goals

- Keeping the old layout as a writable format.
- A package registry (Git/HTTP remains the distribution mechanism for 0.5.0).
- A plugin marketplace or central service.

## 4. Repository layout

```text
<repo>/
├── grapevne.repo.yaml
├── README.md
├── LICENSE
└── modules/
    ├── <namespace>/
    │   └── <module>/
    │       ├── module.yaml
    │       ├── params.schema.json
    │       ├── config/
    │       │   └── config.yaml
    │       ├── workflow/
    │       │   ├── Snakefile
    │       │   ├── envs/
    │       │   └── scripts/
    │       ├── resources/
    │       └── tests/
    └── <namespace>/
        └── <module>/
```

- `<namespace>` groups related modules (organisation, project or domain).
- `<module>` is a stable directory name matching `module.yaml:name`.
- A module is a source or module based on its declared ports; no type folder is
  required.
- Resources/scripts/envs are optional but have conventional locations.
- Tests are optional; the core can run them with `gvne test`.

## 5. Repository manifest

`grapevne.repo.yaml`:

```yaml
schema_version: 2
name: vneyard
title: VNEYard modules
description: Reference modules for GRAPEVNE.
maintainers:
  - name: Kraemer Lab
    url: https://github.com/kraemer-lab

modules:
  - path: modules/Tutorial/copy_run
    version: 1.0.0
  - path: modules/Tutorial/touch
    version: 1.0.0
```

### 5.1 Rules

- `schema_version` must be `2`.
- `name` is stable; renaming is a repository-level decision.
- Each `modules[].path` is relative, must exist, and must contain a valid
  `module.yaml`.
- `version` must match the module metadata.
- Duplicate paths/names are invalid.
- Unknown top-level keys are rejected except `x-*`.
- The manifest is the **primary discovery source**; the GitHub API is only a
  fallback for old repositories.

## 6. Module directory

```text
modules/Tutorial/copy_run/
├── module.yaml
├── params.schema.json
├── config/config.yaml
├── workflow/Snakefile
├── workflow/envs/env.yaml
├── workflow/scripts/copy.py
├── resources/example.txt
└── tests/test.sh
```

- `module.yaml` is defined by RFC-0001.
- `params.schema.json` validates `config/config.yaml`.
- `config/config.yaml` contains values only.
- `workflow/Snakefile` is the entrypoint unless overridden.
- `workflow/envs/env.yaml` is optional; if declared, it must exist.
- `resources/` and `workflow/scripts/` are copied into builds only when
  referenced/packaged.
- `tests/` is not packaged by default; `gvne test` runs it in place.

### 6.1 Composite modules

A module may be composite:

```text
modules/Tutorial/pipeline/
├── module.yaml         # scene: scene.json + boundary mappings
├── scene.json          # v2 scene of internal modules
├── config/config.yaml  # optional defaults for the composite
└── workflow/Snakefile  # placeholder unless the module has standalone behaviour
```

- `module.yaml:scene` points at the embedded scene.
- Each composite port has `mapping: {node, port}`.
- Exactly one output with `mapping: {node}` is supported in `0.5.0`.
- Internal scene sources resolve through the multi-repository index; a composite
  may use modules from other local or online repositories.
- Expansion prefixes internal node IDs with the parent node ID to preserve
  uniqueness.
- Parent boundary edges are rewired to the mapped internal node/port.

## 7. Discovery algorithm

Given a repository + ref:

1. Fetch `grapevne.repo.yaml` at the ref.
2. Validate the manifest.
3. Resolve each module path, fetch `module.yaml`, validate it.
4. Return a list of module descriptors:
   `{repo, ref, commit, path, name, title, version, ports, outputs}`.
5. Cache by `(repo, commit, path, content-hash)`.
6. If no manifest exists:
   - For the `0.5.0` reset, treat the repository as legacy and offer the
     migration tool; do not silently crawl it.
   - A compatibility reader may be enabled behind a flag for demos/tests.

The UI no longer needs to infer module types by crawling `org/type/module`
folders.

## 8. Versioning and refs

- `module.yaml:version` is semver metadata.
- The lockfile pins the resolved **commit** and content hash.
- Branches/tags are selectors; commits are truth.
- Repository manifests may list multiple versions? **No** for 0.5.0 — one active
  version per path. Future: versioned paths or multiple entries with explicit
  selectors.
- Compatibility ranges are advisory; the core enforces the supported Snakemake
  major.

## 9. Config and params

- Each module ships default values in `config/config.yaml`.
- A scene can override values in a scene-local config file (RFC-0001 §7).
- `params.schema.json` drives validation and UI widgets.
- Values must not contain port/namespace metadata.
- Secrets are not permitted in module defaults; runtime env vars/keychain are
  used instead.

## 10. Tests, resources, scripts and envs

| Artifact | Convention | Packaged by default |
| --- | --- | --- |
| `workflow/Snakefile` | entrypoint | yes |
| `workflow/envs/*.yaml` | conda envs | yes, when present |
| `workflow/scripts/*` | helper scripts | yes, when present |
| `resources/*` | static payload | yes, when referenced |
| `tests/*` | module tests | no |
| `config/config.yaml` | defaults | yes |
| `params.schema.json` | validation/UI | yes |

The module wizard writes this layout. Old modules are converted by
`tools/migrate-v1`.

## 11. Lockfile and cache integration

Discovery returns the resolved commit and content hash. The lockfile records:

- repository + manifest version,
- module path + module version,
- ref/commit,
- config hash and content hash.

Cache keys include the content hash, so moving a tag/branch cannot silently
change a locked build.

## 12. v1 migration

`gvne migrate repo <path-or-url>`:

- Detect old `workflows/<org>/<type>/<module>` trees.
- Create `grapevne.repo.yaml` and copy modules into `modules/<namespace>/<name>`.
- Split old config into `module.yaml` metadata + `config/config.yaml` values.
- Generate `params.schema.json` from value types.
- Preserve scripts/resources/envs at conventional paths.
- Report lossy conversions and unsupported constructs.
- Refuse to overwrite without `--force`; keep a backup.

`gvne migrate scene <file>` converts old scenes to RFC-0001 §7.

The converter is a tool, not a runtime path. v1 repositories are not guaranteed
to remain runnable after the reset.

## 13. Reference repository strategy

Options:

1. Migrate `kraemer-lab/vneyard` in place (keeps URL, breaks old clients).
2. Create a new v2 reference repository (e.g. `vneyard-v2` or `gvne-modules`)
   and migrate selected modules.
3. Keep `vneyard` legacy and use a small in-repo fixture repo for tests.

**Recommendation:** create a new v2 reference repository first (option 2),
migrate a small tutorial set, and keep `vneyard` untouched as a legacy source
for converter tests. Merge/replace later if desired.

## 14. Security and trust

- Repository + commit provenance is recorded in the lockfile.
- First execution of a remote module requires explicit consent.
- No secrets in repository files.
- Optional allowlist/signature support for curated repositories.
- The converter never executes module code.

## 15. Acceptance criteria

- [ ] A v2 repository with 2+ modules is discovered via the manifest without
      GitHub directory crawling.
- [ ] `module.yaml` and `params.schema.json` validate.
- [ ] A module builds and runs through the core CLI.
- [ ] Lockfile records repo/manifest/path/commit/version/hashes.
- [ ] The v1 converter handles a representative `vneyard` subtree and reports
      lossy conversions.
- [ ] The old layout is not accepted by the runtime without the converter/flag.

## 16. Open questions

1. Repository name and whether to migrate `vneyard` or create a new reference
   repository.
2. Manifest schema for multiple versions per module (deferred).
3. Whether `resources/` is always packaged or only when referenced.
4. How module tests are expressed (shell, pytest, Snakemake target) for
   `gvne test`.
5. Whether a small in-repo `tests/fixtures/repo-v2` should be the canonical
   example before the external repository exists.
