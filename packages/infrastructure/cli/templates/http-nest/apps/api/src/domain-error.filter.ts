import {
  Catch,
  Injectable,
  type ArgumentsHost,
  type ExceptionFilter,
} from "@nestjs/common";
import { createMapDomainError } from "@eristack/runtime/store/express";
import type { MapDomainErrorOptions } from "@eristack/runtime/store/nest";
import type { Response } from "express";

function asHttpException(exception: unknown): {
  getStatus: () => number;
  getResponse: () => unknown;
} | null {
  if (typeof exception !== "object" || exception === null) return null;
  const candidate = exception as {
    getStatus?: unknown;
    getResponse?: unknown;
  };
  if (
    typeof candidate.getStatus !== "function" ||
    typeof candidate.getResponse !== "function"
  ) {
    return null;
  }
  return candidate as {
    getStatus: () => number;
    getResponse: () => unknown;
  };
}

/** Duck-type Nest HTTP errors so duplicate `@nestjs/common` copies still map to 4xx. */
export function createAppDomainErrorFilter(
  options?: MapDomainErrorOptions,
): new () => ExceptionFilter {
  const mapDomainError = createMapDomainError(options);
  @Catch()
  @Injectable()
  class AppDomainErrorFilter implements ExceptionFilter {
    catch(exception: unknown, host: ArgumentsHost) {
      const res = host.switchToHttp().getResponse<Response>();
      const http = asHttpException(exception);
      if (http) {
        const status = http.getStatus();
        const body = http.getResponse();
        if (body) {
          res.status(status).json(
            typeof body === "string"
              ? { statusCode: status, message: body }
              : body,
          );
          return;
        }
      }
      mapDomainError(exception, res);
    }
  }
  return AppDomainErrorFilter;
}
