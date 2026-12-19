declare module "@eristack/epoch/backseat" {
  export function registerEpochBackseat(
    api: unknown,
    options: { basePath: string },
  ): unknown;
}