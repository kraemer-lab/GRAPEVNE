# Composite modules

Composite modules contain their own v2 scene. On the canvas, double-click a
composite module or select it and choose **Open module** to open its scene in a
new tab.

- The tab strip shows the root workflow and any open composite scenes.
- Remote composite modules are read-only until you choose **Fork module** and
  select a local v2 repository.
- Local composite modules can be edited and written back with **Save module**.
- Builds run from the root workflow tab and flatten composite modules in the core.
- Workflow parameters defined on the root workflow are available to bindings
  inside nested scenes.
