import { describe, expect, it } from "vitest";

import { createTenantGateway } from "../../../src/tenancy/vercel/index.js";
import { BASE, MES_ORIGIN, SECRET } from "./helpers.js";

const valid = {
  baseDomain: BASE,
  apps: { mes: MES_ORIGIN },
  secret: SECRET,
};

describe("createTenantGateway option validation", () => {
  it.each([
    [{ ...valid, secret: "" }, "empty secret"],
    [{ ...valid, apps: { "": MES_ORIGIN } }, "empty app name"],
    [{ ...valid, apps: { MES: MES_ORIGIN } }, "uppercase app name"],
    [{ ...valid, apps: { "1mes": MES_ORIGIN } }, "app name leading digit"],
    [{ ...valid, apps: { mes_app: MES_ORIGIN } }, "app name underscore"],
    [{ ...valid, apps: { mes: "not-a-url" } }, "relative app upstream"],
    [{ ...valid, apps: { mes: "ftp://erista-mes.vercel.app" } }, "non-http app upstream"],
    [{ ...valid, landing: "notaurl" }, "invalid landing"],
    [{ ...valid, reserved: { Admin: MES_ORIGIN } }, "uppercase reserved label"],
    [{ ...valid, reserved: { a: MES_ORIGIN } }, "reserved label too short"],
    [{ ...valid, reserved: { "admin_x": MES_ORIGIN } }, "reserved underscore"],
    [{ ...valid, reserved: { admin: "notaurl" } }, "invalid reserved upstream"],
  ])("throws for %s", (opts) => {
    expect(() => createTenantGateway(opts)).toThrow();
  });

  it("accepts a trailing slash on an upstream and still creates the gateway", () => {
    expect(() =>
      createTenantGateway({
        ...valid,
        apps: { mes: `${MES_ORIGIN}/` },
      }),
    ).not.toThrow();
  });
});
