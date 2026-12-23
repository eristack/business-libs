---
"@eristack/cli": patch
---

Run the planner outside Node, and see which layer wrote each line

- `buildLayer(source, answers, catalog)` turns a template layer into its files and patches. It has no Node imports. `readLayerSource(id)` from `@eristack/cli/node` reads the layer.
- `composeWithOrigins({ layers, blueprint })` returns the files and, for each one, the layer that ships it, the layers that changed it, and the lines they inserted. `compose` still returns only the files, with the same bytes.
- `promptAnswers` is exported from the root too. Its `stdin` only needs `on` and `resume`, so the interactive prompt also runs in a browser.
