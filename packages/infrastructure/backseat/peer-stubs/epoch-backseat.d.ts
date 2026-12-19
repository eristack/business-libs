declare module "@eristack/runtime/epoch/backseat" {
  export function registerEpochBackseat(
    api: unknown,
    options: { basePath: string },
  ): unknown;
}