import { cookies } from "next/headers";
import {
  ADMIN_SESSION_COOKIE,
  verifySessionToken,
} from "./session";

export async function readAdminSession(
  sessionSecret: string,
): Promise<boolean> {
  const jar = await cookies();
  const token = jar.get(ADMIN_SESSION_COOKIE)?.value;
  if (!token) return false;
  const result = verifySessionToken(token, {
    secret: sessionSecret,
    now: () => Date.now(),
  });
  return result.ok;
}