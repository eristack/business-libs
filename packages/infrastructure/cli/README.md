# @eristack/cli

Walking-skeleton CLI for generating an Eristack ERP (`questions`, `plan`, `init`).

## `--link-workspace <repoRoot>` (CI / local only)

`eristack init --link-workspace <repoRoot>` rewrites every `@eristack/*` dependency in the generated `package.json` files to `link:<repoRoot>/packages/<group>/<pkg>`. Package directories are resolved by scanning `packages/*/*/package.json` for the package name.

This flag is for CI and local smoke tests against an unpublished workspace. It is not a `questions` option. Default `init` still pins registry versions from `catalog.json`.
