declare module "@eristack/pbac/backseat" {
  export function registerPbacBackseat(
    api: unknown,
    options: { basePath: string; pbac: unknown },
  ): void;
}