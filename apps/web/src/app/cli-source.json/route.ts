import { cliSource } from "@/lib/cli/server";

export const dynamic = "force-static";

export function GET() {
  return Response.json(cliSource());
}
