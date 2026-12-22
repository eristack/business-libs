import { TenantBusyError, TenantNotFoundError, TenantSuspendedError } from "./errors.js";
import { parseTenantKey, type TenantKey } from "./keys.js";
import type { TenantRecord, TenantStatus, TenantStorage, TenantStore } from "./types.js";

export type TenantRuntimeBuild<Handle, Ctx> = (
  handle: Handle,
  key: TenantKey,
) => Ctx | Promise<Ctx>;

export type TenantRuntimeSeed<Ctx> = (ctx: Ctx) => void | Promise<void>;

export type CreateTenantRuntimeOptions<Handle, Ctx> = {
  store: TenantStore;
  storage: TenantStorage<Handle>;
  build: TenantRuntimeBuild<Handle, Ctx>;
  maxActive?: number;
  idleMs?: number;
  migrateOnFirstUse?: boolean;
  now?: () => number;
};

export type TenantRuntime<Ctx> = {
  get(key: TenantKey): Promise<Ctx>;
  provision(
    input: { key: string; name: string; meta?: Record<string, unknown> },
    seed?: TenantRuntimeSeed<Ctx>,
  ): Promise<TenantRecord>;
  reset(key: TenantKey, seed?: TenantRuntimeSeed<Ctx>): Promise<TenantRecord>;
  remove(key: TenantKey): Promise<void>;
  migrateAll(opts?: {
    concurrency?: number;
  }): Promise<Array<{ key: TenantKey; applied: number }>>;
  evict(key: TenantKey): Promise<void>;
  closeAll(): Promise<void>;
};

type CacheEntry<Handle, Ctx> = {
  handle: Handle;
  ctx: Ctx;
  lastUsed: number;
};

function isoNow(now: () => number): string {
  return new Date(now()).toISOString();
}

async function closeQuietly<Handle>(
  storage: TenantStorage<Handle>,
  handle: Handle,
): Promise<void> {
  try {
    await storage.close(handle);
  } catch {
    // Keep the original failure; the handle is no longer cached.
  }
}

export function createTenantRuntime<Handle, Ctx>(
  options: CreateTenantRuntimeOptions<Handle, Ctx>,
): TenantRuntime<Ctx> {
  const store = options.store;
  const storage = options.storage;
  const build = options.build;
  const maxActive = options.maxActive ?? 20;
  const idleMs = options.idleMs ?? 60_000;
  const migrateOnFirstUse = options.migrateOnFirstUse ?? true;
  const now = options.now ?? Date.now;

  const cache = new Map<TenantKey, CacheEntry<Handle, Ctx>>();
  const inflightFills = new Map<TenantKey, Promise<Ctx>>();
  const inflightProvisions = new Map<TenantKey, Promise<TenantRecord>>();
  let timer: ReturnType<typeof setInterval> | undefined;

  function stopTimer(): void {
    if (timer === undefined) return;
    clearInterval(timer);
    timer = undefined;
  }

  function ensureTimer(): void {
    if (timer !== undefined || cache.size === 0) return;
    timer = setInterval(() => {
      void sweepIdle();
    }, Math.max(idleMs, 1));
    timer.unref?.();
  }

  // `quiet` is for background eviction (idle sweep, LRU): a failing close must not
  // break the unrelated request that triggered it, nor leave a closed handle cached.
  async function evictInternal(key: TenantKey, quiet = false): Promise<void> {
    const entry = cache.get(key);
    if (!entry) return;
    cache.delete(key);
    if (cache.size === 0) stopTimer();
    if (quiet) await closeQuietly(storage, entry.handle);
    else await storage.close(entry.handle);
  }

  async function sweepIdle(): Promise<void> {
    const cutoff = now() - idleMs;
    const stale: TenantKey[] = [];
    for (const [key, entry] of cache) {
      if (entry.lastUsed <= cutoff) stale.push(key);
    }
    for (const key of stale) {
      await evictInternal(key, true);
    }
  }

  async function enforceMaxActive(): Promise<void> {
    while (cache.size > maxActive) {
      const oldest = cache.keys().next().value;
      if (oldest === undefined) break;
      await evictInternal(oldest, true);
    }
  }

  function touch(key: TenantKey, entry: CacheEntry<Handle, Ctx>): void {
    cache.delete(key);
    entry.lastUsed = now();
    cache.set(key, entry);
  }

  async function cachePut(
    key: TenantKey,
    handle: Handle,
    ctx: Ctx,
  ): Promise<void> {
    const existing = cache.get(key);
    if (existing) {
      cache.delete(key);
      if (existing.handle !== handle) {
        await storage.close(existing.handle);
      }
    }
    cache.set(key, { handle, ctx, lastUsed: now() });
    ensureTimer();
    await enforceMaxActive();
  }

  async function fillCache(key: TenantKey): Promise<Ctx> {
    let handle: Handle | undefined;
    try {
      handle = await storage.connect(key);
      if (migrateOnFirstUse) {
        await storage.withLock(key, () => storage.migrate(key));
      }
      const ctx = await build(handle, key);
      await cachePut(key, handle, ctx);
      return ctx;
    } catch (error) {
      if (handle !== undefined) await closeQuietly(storage, handle);
      throw error;
    }
  }

  async function requireRecord(key: TenantKey): Promise<TenantRecord> {
    const record = await store.get(key);
    if (!record || record.status === "deleting") {
      throw new TenantNotFoundError(key);
    }
    return record;
  }

  function assertGettable(record: TenantRecord): void {
    if (record.status === "suspended") throw new TenantSuspendedError(record.key);
    if (record.status === "provisioning") throw new TenantBusyError(record.key);
    if (record.status !== "active") throw new TenantNotFoundError(record.key);
  }

  async function putStatus(
    record: TenantRecord,
    status: TenantStatus,
    patch?: Partial<Pick<TenantRecord, "name" | "meta">>,
  ): Promise<TenantRecord> {
    const next: TenantRecord = {
      ...record,
      ...patch,
      status,
      updatedAt: isoNow(now),
      meta: patch?.meta ?? record.meta,
    };
    await store.put(next);
    return next;
  }

  async function activateLocked(
    key: TenantKey,
    record: TenantRecord,
    seed?: TenantRuntimeSeed<Ctx>,
    recreate?: boolean,
  ): Promise<TenantRecord> {
    let handle: Handle | undefined;
    try {
      if (recreate) await storage.drop(key);
      await storage.create(key);
      await storage.migrate(key);
      handle = await storage.connect(key);
      const ctx = await build(handle, key);
      if (seed) await seed(ctx);
      const active = await putStatus(record, "active");
      await cachePut(key, handle, ctx);
      return active;
    } catch (error) {
      if (handle !== undefined) await closeQuietly(storage, handle);
      throw error;
    }
  }

  return {
    async get(key) {
      await sweepIdle();
      const record = await store.get(key);
      if (!record || record.status === "deleting") {
        throw new TenantNotFoundError(key);
      }
      assertGettable(record);

      const cached = cache.get(key);
      if (cached) {
        touch(key, cached);
        return cached.ctx;
      }

      const pending = inflightFills.get(key);
      if (pending) return pending;

      const fill = fillCache(key).finally(() => {
        inflightFills.delete(key);
      });
      inflightFills.set(key, fill);
      return fill;
    },

    async provision(input, seed) {
      const key = parseTenantKey(input.key);
      const pending = inflightProvisions.get(key);
      if (pending) return pending;

      const work = storage
        .withLock(key, async () => {
          const existing = await store.get(key);
          if (existing?.status === "active") return existing;
          if (existing?.status === "suspended") {
            throw new TenantSuspendedError(key);
          }
          if (existing?.status === "deleting") throw new TenantBusyError(key);

          const createdAt = existing?.createdAt ?? isoNow(now);
          const provisioning: TenantRecord = {
            key,
            name: input.name,
            status: "provisioning",
            createdAt,
            updatedAt: isoNow(now),
            meta: input.meta ?? existing?.meta ?? {},
          };
          await store.put(provisioning);
          return activateLocked(key, provisioning, seed);
        })
        .finally(() => {
          inflightProvisions.delete(key);
        });

      inflightProvisions.set(key, work);
      return work;
    },

    async reset(key, seed) {
      await requireRecord(key);
      return storage.withLock(key, async () => {
        const current = await store.get(key);
        if (!current || current.status === "deleting") {
          throw new TenantNotFoundError(key);
        }
        await evictInternal(key);
        const provisioning = await putStatus(current, "provisioning");
        return activateLocked(key, provisioning, seed, true);
      });
    },

    async remove(key) {
      const existing = await store.get(key);
      if (!existing) throw new TenantNotFoundError(key);
      await putStatus(existing, "deleting");
      await evictInternal(key);
      await storage.withLock(key, async () => {
        await storage.drop(key);
      });
      await store.remove(key);
    },

    async migrateAll(opts) {
      const concurrency = Math.max(1, opts?.concurrency ?? 4);
      const active = (await store.list()).filter(
        (record) => record.status === "active",
      );
      const results: Array<
        | { ok: true; key: TenantKey; applied: number }
        | { ok: false; key: TenantKey; error: unknown }
      > = Array.from({ length: active.length });

      let next = 0;
      async function worker(): Promise<void> {
        while (next < active.length) {
          const index = next;
          next += 1;
          const record = active[index];
          if (!record) continue;
          try {
            const migrated = await storage.withLock(record.key, () =>
              storage.migrate(record.key),
            );
            results[index] = {
              ok: true,
              key: record.key,
              applied: migrated.applied,
            };
          } catch (error) {
            results[index] = { ok: false, key: record.key, error };
          }
        }
      }

      const workers = Array.from(
        { length: Math.min(concurrency, active.length) },
        () => worker(),
      );
      await Promise.all(workers);

      const failed = results.filter(
        (result): result is { ok: false; key: TenantKey; error: unknown } =>
          result != null && !result.ok,
      );
      if (failed.length > 0) {
        throw new AggregateError(
          failed.map((result) => result.error),
          `migrateAll failed for: ${failed.map((result) => result.key).join(", ")}`,
        );
      }

      return results.flatMap((result) =>
        result?.ok ? [{ key: result.key, applied: result.applied }] : [],
      );
    },

    async evict(key) {
      await sweepIdle();
      const pending = inflightFills.get(key);
      if (pending) {
        try {
          await pending;
        } catch {
          // Fill already closed its handle.
        }
      }
      await evictInternal(key);
    },

    async closeAll() {
      await Promise.allSettled([
        ...inflightFills.values(),
        ...inflightProvisions.values(),
      ]);
      const keys = [...cache.keys()];
      const errors: unknown[] = [];
      for (const key of keys) {
        try {
          await evictInternal(key);
        } catch (error) {
          errors.push(error);
        }
      }
      stopTimer();
      if (errors.length > 0) {
        throw new AggregateError(errors, "closeAll: some tenant handles failed to close");
      }
    },
  };
}
