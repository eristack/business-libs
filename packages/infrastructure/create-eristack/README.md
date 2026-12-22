# create-eristack

Tiny shim so `pnpm create eristack` works. Bin: `create-eristack`. Every invocation becomes `@eristack/cli` `eristack init` with the same arguments.

```bash
pnpm create eristack my-erp
# equivalent to: eristack init my-erp
```

On a TTY, `init` asks the offered decision questions. Agents should pass `--answers` or `--preset` and `--json`. See `@eristack/cli` [getting started](../cli/docs/getting-started.md).
