# TutorialBuilder

The TutorialBuilder workflow demonstrates data flow, module parameters and
per-module conda environments.

The default repository provides these modules:

- **Download** — downloads `test-data/tutorial.csv`.
- **Filter** — filters the CSV by country code.
- **AggregateByMonth** — aggregates selected columns by month.
- **Select** — reduces the table to selected columns.
- **Plot** — writes a PNG plot of the selected columns.

Build the chain:

```text
Download → Filter → AggregateByMonth → Select → Plot
```

Use the module configuration panes to inspect or change parameters such as the
country code, date column and plot columns. The Plot module writes
`results/plot_data/plot.png` instead of opening an interactive window, so the
workflow is suitable for headless runs.

Choose **Build & Run → Test build** to run it. The first run creates the conda
environment used by the tutorial modules.
