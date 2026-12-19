declare module "@eristack/access/pbac/backseat" {
  export function registerPbacBackseat(
    api: unknown,
    options: { basePath: string; pbac: unknown },
  ): void;
}