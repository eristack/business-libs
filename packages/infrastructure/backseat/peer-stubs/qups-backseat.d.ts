declare module "@eristack/qups/backseat" {
  export function registerQupsBackseat(
    api: unknown,
    options: { basePath: string },
  ): void;
}