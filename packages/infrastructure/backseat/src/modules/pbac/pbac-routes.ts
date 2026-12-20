import {
  businessPolicyDenied,
  requireParam,
} from "@eristack/runtime/store/adapters";
import type { BackseatHandlerContext, BackseatResponse } from "../../core/types.js";
import { BusinessPolicyDeniedError } from "@eristack/access/pbac";
import type { Pbac, PbacInput } from "@eristack/access/pbac";

export function createPbacRoutes(pbac: Pbac) {
  return [
    {
      method: "POST" as const,
      segment: "/check/:policyId",
      name: "pbac.check",
      handler: async (ctx: BackseatHandlerContext) => {
        const policyId = requireParam(ctx.params.policyId, "policyId required");
        if (typeof policyId !== "string") return policyId;
        return { status: 200, body: await pbac.check(policyId, ctx.json<PbacInput>()) };
      },
    },
    {
      method: "POST" as const,
      segment: "/authorize/:policyId",
      name: "pbac.authorize",
      handler: async (ctx: BackseatHandlerContext) => {
        const policyId = requireParam(ctx.params.policyId, "policyId required");
        if (typeof policyId !== "string") return policyId;
        try {
          await pbac.authorize(policyId, ctx.json<PbacInput>());
          return { status: 204, body: null };
        } catch (error) {
          const denied =
            error instanceof BusinessPolicyDeniedError ||
            (error instanceof Error &&
              error.name === "BusinessPolicyDeniedError" &&
              "policyId" in error);
          if (denied) {
            const e = error as BusinessPolicyDeniedError;
            return businessPolicyDenied(e.policyId, e.reason);
          }
          throw error;
        }
      },
    },
  ] satisfies Array<{
    method: "POST";
    segment: string;
    name: string;
    handler: (ctx: BackseatHandlerContext) => Promise<BackseatResponse>;
  }>;
}

