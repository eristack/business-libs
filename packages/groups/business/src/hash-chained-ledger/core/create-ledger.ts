import { entityIdFactory } from "@eristack/primitives/entity-id";
import {
  assertBalanceEquation,
  computeClosing,
  zeroAmount,
} from "./balance.js";
import { HashChainedLedgerError, LedgerEntryIdInvalidError } from "./errors.js";
import { hashLedgerEntry } from "./hash.js";
import type {
  AppendLedgerEntryInput,
  CreateHashChainedLedgerOptions,
  HashChainedLedger,
  LedgerEntry,
} from "./types.js";
import { isLedgerUniqueViolation } from "./idempotency.js";
import { assertChainIntact, verifyEntries } from "./verify.js";

const MAX_SEQUENCE_CONTENTION_RETRIES = 32;
const LEDGER_ENTRY_ID_MAX_LENGTH = 64;

function assertLedgerEntryId(id: string): void {
  if (
    id.length === 0 ||
    id.length > LEDGER_ENTRY_ID_MAX_LENGTH ||
    id !== id.trim()
  ) {
    throw new LedgerEntryIdInvalidError(
      `Ledger entry id must be a non-empty trimmed string of at most ${LEDGER_ENTRY_ID_MAX_LENGTH} characters`,
    );
  }
}

export function createHashChainedLedger(
  options: CreateHashChainedLedgerOptions,
): HashChainedLedger {
  const store = options.store;
  const idFactory = options.idFactory ?? entityIdFactory;
  const now = options.now ?? (() => new Date());

  return {
    async append(input: AppendLedgerEntryInput): Promise<LedgerEntry> {
      if (input.idempotencyKey?.trim()) {
        const key = input.idempotencyKey.trim();
        const existing = await store.findByIdempotencyKey(input.chainId, key);
        if (existing) return existing;
      }

      for (let attempt = 0; attempt < MAX_SEQUENCE_CONTENTION_RETRIES; attempt++) {
        const tip = await store.getTip(input.chainId);
        const inAmount = input.inAmount ?? zeroAmount();
        const outAmount = input.outAmount ?? zeroAmount();
        const adjustment = input.adjustment ?? zeroAmount();

        let openingBalance: string;
        let sequence: number;
        let prevHash: string | null;

        if (!tip) {
          if (input.openingBalance == null) {
            throw new HashChainedLedgerError(
              `openingBalance is required to open chain "${input.chainId}"`,
            );
          }
          openingBalance = input.openingBalance;
          sequence = 1;
          prevHash = null;
        } else {
          openingBalance = tip.closingBalance;
          sequence = tip.sequence + 1;
          prevHash = tip.entryHash;
          if (
            input.openingBalance != null &&
            input.openingBalance !== openingBalance
          ) {
            throw new HashChainedLedgerError(
              `openingBalance must equal tip closing (${openingBalance}); got ${input.openingBalance}`,
            );
          }
        }

        const closingBalance = computeClosing({
          openingBalance,
          inAmount,
          outAmount,
          adjustment,
        });

        const occurredAt =
          input.occurredAt instanceof Date
            ? input.occurredAt.toISOString()
            : (input.occurredAt ?? now().toISOString());

        const entryId = input.id ?? idFactory();
        assertLedgerEntryId(entryId);

        const unsigned: Omit<LedgerEntry, "entryHash"> = {
          id: entryId,
          chainId: input.chainId,
          sequence,
          openingBalance,
          inAmount,
          outAmount,
          adjustment,
          closingBalance,
          entryType: input.entryType,
          entryTypeId: input.entryTypeId,
          occurredAt,
          prevHash,
          meta: input.meta,
          idempotencyKey: input.idempotencyKey?.trim() || null,
        };

        assertBalanceEquation(unsigned);
        const entryHash = await hashLedgerEntry(unsigned);
        const entry: LedgerEntry = { ...unsigned, entryHash };

        try {
          await store.append(entry);
        } catch (err) {
          if (input.idempotencyKey?.trim() && isLedgerUniqueViolation(err)) {
            const again = await store.findByIdempotencyKey(
              input.chainId,
              input.idempotencyKey.trim(),
            );
            if (again) return again;
          }
          if (
            isLedgerUniqueViolation(err) &&
            attempt < MAX_SEQUENCE_CONTENTION_RETRIES - 1
          ) {
            continue;
          }
          throw err;
        }

        await store.upsertSnapshot({
          chainId: entry.chainId,
          sequence: entry.sequence,
          balance: entry.closingBalance,
          entryHash: entry.entryHash,
          updatedAt: entry.occurredAt,
        });
        return entry;
      }

      throw new HashChainedLedgerError(
        `append failed after ${MAX_SEQUENCE_CONTENTION_RETRIES} sequence contention retries on "${input.chainId}"`,
      );
    },

    list(chainId) {
      return store.listByChain(chainId);
    },

    tip(chainId) {
      return store.getTip(chainId);
    },

    snapshot(chainId) {
      return store.getSnapshot(chainId);
    },

    async verify(chainId) {
      const entries = await store.listByChain(chainId);
      return assertChainIntact(chainId, entries);
    },

    async check(chainId) {
      const entries = await store.listByChain(chainId);
      return verifyEntries(chainId, entries);
    },
  };
}

