# Quick start

1. Download and launch GRAPEVNE.
2. Open **Workflow** from the left navigation.
3. Wait for the default repository, [`kraemer-lab/grapevne-modules`](https://github.com/kraemer-lab/grapevne-modules),
   to load.
4. Drag the **Hello** module onto the canvas.
5. Select the module and review its configuration.
6. Open **Build & Run** and choose **Test build**.

The first test build creates a local Snakemake v9 runtime under your user data
directory. This requires network access and can take a few minutes. Later runs
reuse the prepared runtime.

The Hello module writes `results/hello/hello.txt`. Use **Open results** to open
the generated results folder. Build and run output is shown in the **Log** and
**Terminal** tabs below the canvas.

## Next steps

- [TutorialBuilder workflow](../guides/walkthroughs/tutorial.md)
- [Dengue pipeline](../guides/walkthroughs/dengue.md)
- [Build and distribute a workflow](build_a_workflow.md)
- [Run an exported workflow](run_workflow.md)

## Troubleshooting

### The module list does not appear

Open **Settings → Sources** and check that the default repository is active and
has the URL `kraemer-lab/grapevne-modules`.

### The Hello module does not run

Choose **Build & Run → Delete test build**, then try **Test build** again. The
first run may still be preparing the Snakemake runtime.
