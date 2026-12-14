# Validation and errors

GRAPEVNE validates scenes, repository manifests, module metadata and module
parameters before building.

- Required input ports must be connected before a workflow can run.
- Module parameter values are validated against `params.schema` when a module
  provides one.
- Unsupported legacy scenes are rejected; only schema version 2 is supported.
- Build failures are reported in the status bar and in the **Log** tab with the
  underlying error detail.

Use the module **Validate** action to check required ports for an individual
module before running a full build.
