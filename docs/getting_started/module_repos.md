# Module repositories

GRAPEVNE v2 discovers modules from repositories defined by a
`grapevne.repo.yaml` manifest and per-module `module.yaml` files.

## Repository layout

```text
my-repo/
├── grapevne.repo.yaml
└── modules/
    └── Tutorial/
        └── copy_run/
            ├── module.yaml
            ├── config/
            │   └── config.yaml
            └── workflow/
                └── Snakefile
```

A minimal manifest:

```yaml
schema_version: 2
name: my-repo
title: My GRAPEVNE modules
modules:
  - path: modules/Tutorial/copy_run
    version: 1.0.0
```

## Add a repository

Open **Settings → Sources**:

- **Add** creates a new repository entry. Set it to `local` or `github` and
  provide the folder or `owner/repository` URL.
- **Clone** clones a GitHub repository into a local folder.
- **Remove** deletes the selected repository from the list.

Local repositories are editable and support module editing and composite scene
saving. GitHub repositories are read-only until a module is forked locally.
