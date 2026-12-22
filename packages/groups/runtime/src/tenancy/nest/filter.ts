import {
  Catch,
  type ArgumentsHost,
  type ExceptionFilter,
} from "@nestjs/common";
import type { Response } from "express";

import { mapTenantError } from "../core/errors.js";

@Catch()
export class TenantExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const mapped = mapTenantError(exception);
    if (!mapped) throw exception;
    const res = host.switchToHttp().getResponse<Response>();
    res.status(mapped.status).json(mapped.body);
  }
}
