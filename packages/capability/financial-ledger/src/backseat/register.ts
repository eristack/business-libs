import { registerMountedRoutes } from "@eristack/runtime/store/adapters";
import type { Backseat } from "@eristack/backseat";
import { createBackseatLedgerStore } from "@eristack/hash-chained-ledger/backseat";
import {
  createFinancialLedger,
  type FinancialLedger,
  type FinancialPostInput,
} from "../core/create-financial-ledger.js";
import { createFinancialLedgerRoutes } from "./ledger-routes.js";

export type RegisterFinancialLedgerBackseatOptions = {
  basePath?: string;
  ledger?: FinancialLedger;
};

/** @deprecated Removed with the group migration; no replacement (Backseat is a frozen dev tool). */
export function registerFinancialLedgerBackseat(
  api: Backseat,
  options: RegisterFinancialLedgerBackseatOptions = {},
): FinancialLedger {
  const ledger =
    options.ledger ??
    createFinancialLedger({
      store: createBackseatLedgerStore({ store: api.store }),
    });

  registerMountedRoutes(
    api,
    options.basePath ?? "/financial-ledger",
    createFinancialLedgerRoutes(ledger),
  );

  api.registerAction("financialLedger.post", async ({ input }) =>
    ledger.post(input as FinancialPostInput),
  );

  return ledger;
}

export { createBackseatLedgerStore } from "@eristack/hash-chained-ledger/backseat";

