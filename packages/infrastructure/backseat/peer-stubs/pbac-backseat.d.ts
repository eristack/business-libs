declare module "@eristack/backseat/modules/pbac" {
  export function registerPbacBackseat(
    api: unknown,
    options: { basePath: string; pbac: unknown },
  ): void;
}