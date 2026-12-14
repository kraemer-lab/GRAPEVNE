# Convert a Snakemake workflow to a GRAPEVNE module

A GRAPEVNE module is still a Snakemake workflow. The wrapper adds a manifest,
namespaced boundary paths and a generated top-level module entry.

## Before

A standalone workflow might look like this:

```python
configfile: "config/config.yaml"

rule all:
    input:
        "results/out/data.csv"

rule copy_run:
    input:
        "results/in/data.csv"
    output:
        "results/out/data.csv"
    params:
        threshold=config["threshold"]
    shell:
        "cp {input} {output}"
```

## After: module layout

```text
modules/Tutorial/copy_run/
├── module.yaml
├── params.schema.json
├── config/config.yaml
└── workflow/
    └── Snakefile
```

`module.yaml` declares the graph boundary:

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
    optional: false
    multiple: false

outputs:
  - ref: out
    namespace: out
    label: Result

params:
  schema: params.schema.json
  defaults: config/config.yaml

entrypoint: workflow/Snakefile
```

Use `grapevne_helper` at the workflow boundary:

```python
configfile: "config/config.yaml"

from grapevne_helper import Grapevne

gv = Grapevne(config)

rule all:
    input:
        gv.output("out", "data.csv")

rule copy_run:
    input:
        gv.input("in", "data.csv")
    output:
        gv.output("out", "data.csv")
    params:
        threshold=gv.param("threshold", 0.5)
    shell:
        "cp {input} {output}"
```

The important substitutions are:

| Standalone workflow | Module workflow |
| --- | --- |
| `"results/in/data.csv"` | `gv.input("in", "data.csv")` |
| `"results/out/data.csv"` | `gv.output("out", "data.csv")` |
| `config["threshold"]` | `gv.param("threshold", 0.5)` |

`gv.input()` resolves to the upstream module's output namespace.
`gv.output()` resolves to this module's generated rule namespace.
Both live under `results/<namespace>/...`.

## Parameters

`config/config.yaml` holds the default values:

```yaml
input: results/in/data.csv
output: results/out/data.csv
threshold: 0.5
```

`params.schema.json` is optional but recommended. It drives the typed parameter
editor and validates values before building:

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "type": "object",
  "properties": {
    "threshold": {
      "type": "number"
    }
  },
  "additionalProperties": false
}
```

## Scaffold a module

The CLI can create the module layout and a working boundary template:

```bash
gvne module init path/to/repo/modules/Tutorial/copy_run \
  --name copy_run \
  --title "Copy run" \
  --input in \
  --output-port out \
  --param threshold=0.5
```

This writes `module.yaml`, `config/config.yaml`, `params.schema.json` and a
`workflow/Snakefile` using `grapevne_helper`. Replace the placeholder command with
the real module implementation.

## Register the module

Add it to the repository manifest:

```yaml
modules:
  - path: modules/Tutorial/copy_run
    version: 1.0.0
```

## What the build generates

The build copies the module to `workflow/modules/copy_run`, copies
`grapevne_helper.py`, and generates a top-level Snakefile:

```python
module copy_run:
    snakefile:
        config["copy_run"]["snakefile"]
    config:
        config["copy_run"]["config"]

use rule * from copy_run exclude _test as copy_run_*

rule all:
    default_target: True
    input:
        rules.copy_run_all.input,
```

The generated config contains the resolved boundary:

```yaml
copy_run:
  config:
    gvne:
      inputs:
        in: touch
      outputs:
        out: copy_run
      namespace: copy_run
```

## Current constraints

- **One output namespace per module.** A module can write multiple files into
  that namespace, but the build currently rejects more than one `outputs` entry.
- **Boundary paths must use `gv.input()` / `gv.output()`.** Copying an existing
  Snakefile without changing its result paths will not connect it to the graph.
- **Unsupported Snakemake features need a test or an explicit error.** Wildcards,
  checkpoints, notebooks, containers and dynamic outputs are not all covered by
  the current examples.
- **Remote composite scenes may use local-looking sources.** A local source
  inside a scene loaded from an online repository is treated as part of that
  online repository during publish.
