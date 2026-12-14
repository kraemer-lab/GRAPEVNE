# Dengue pipeline

The Dengue pipeline is the native v2 port of the v1
[`kraemer-lab/vneyard` Dengue workflow](https://github.com/kraemer-lab/vneyard/tree/main/workflows/Dengue).
It exercises sequence acquisition and cleaning, serotype assignment, alignment,
subsampling, tree building, tree-time analysis, mutation and migration analysis,
and Auspice export.

## Scenes

The default repository provides:

- `scenes/dengue-dta.json` — the mainline DTA workflow. Requires a local GISAID
  FASTA/TSV export.
- `scenes/dengue-dta-public.json` — development and CI variant using public
  GenBank data plus the synthetic `fixture_gisaid` module.
- `scenes/dengue-hyphy.json` — full DTA plus HyPhy hypothesis testing.

The synthetic fixture is not real GISAID data. It exists to exercise the GISAID
ingestion path without redistributing GISAID records.

## GISAID data

GISAID requires a registered account and acceptance of its data-use terms. The
data cannot be downloaded anonymously and should not be committed to this
repository.

For the original DTA scene, set the **LinkLocalFolder** parameter to the folder
containing:

```text
gisaid_arbo_2024_11_18_17.fasta
gisaid_arbo_2024_11_18_17.tsv
```

The TSV must contain the GISAID columns expected by the processing module,
including accession, serotype, collection date, location and host.

## Running

For the public-data scene:

1. Open **Scene → Load scene** and select `dengue-dta-public.json`.
2. Choose **Build & Run → Test build**, or **Build workflow** for a runnable
   archive.
3. The pipeline downloads public GenBank data and runs the synthetic GISAID
   fixture through the merge path.

The public-data DTA workflow completed a full 105-step run in about 48 minutes
on one core during the v2 port. It produced Auspice JSON files, transmission
lineage tables and movement plots. The original GISAID DTA workflow can take a
similar time or longer depending on the dataset and available compute. Run it
with a single core unless the module dependencies have been revalidated for
parallelism.

## HyPhy

`dengue-hyphy.json` adds the HyPhy modules and can run overnight. For 0.5 the
HyPhy scene is validated, built and dry-run; a full overnight execution is a
separate acceptance run.

## Exporting

For larger workflows, prefer **Build workflow** and run the exported archive
with `run.sh`/`run.ps1` rather than using the interactive test build. See
[Run an exported workflow](../../getting_started/run_workflow.md).
