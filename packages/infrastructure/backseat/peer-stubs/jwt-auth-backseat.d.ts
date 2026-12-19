declare module "@eristack/backseat/modules/jwt-auth" {
  export function registerJwtAuthBackseat(
    api: unknown,
    options: {
      basePath: string;
      jwtAuth: unknown;
      refreshTokenTransport?: "body" | "cookie";
    },
  ): void;
}