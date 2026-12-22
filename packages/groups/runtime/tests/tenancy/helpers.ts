import type { TenantKey } from "../../src/tenancy/index.js";
import type { TenantStorage } from "../../src/tenancy/index.js";

export type FakeHandle = {
  id: number;
  key: TenantKey;
  state: Record<string, unknown>;
};

export type FakeStorageCall = {
  op: "connect" | "close" | "create" | "migrate" | "drop" | "withLock";
  key?: TenantKey;
  handleId?: number;
};

export type FakeStorageFailure = {
  op: FakeStorageCall["op"];
  key?: TenantKey;
  error?: Error;
  times?: number;
};

type PendingFailure = FakeStorageFailure & { remaining: number };

export type FakeTenantStorage = TenantStorage<FakeHandle> & {
  calls: FakeStorageCall[];
  handles: FakeHandle[];
  openCount(): number;
  fail(failure: FakeStorageFailure): void;
  delay(op: FakeStorageCall["op"], ms: number): void;
  maxConcurrent(op: FakeStorageCall["op"]): number;
  created: Set<TenantKey>;
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export function createFakeTenantStorage(): FakeTenantStorage {
  const calls: FakeStorageCall[] = [];
  const handles: FakeHandle[] = [];
  const open = new Set<FakeHandle>();
  const created = new Set<TenantKey>();
  const failures: PendingFailure[] = [];
  const delays = new Map<FakeStorageCall["op"], number>();
  const inflight = new Map<FakeStorageCall["op"], number>();
  const maxInflight = new Map<FakeStorageCall["op"], number>();
  const locks = new Map<string, Promise<void>>();
  let nextId = 1;

  function takeFailure(op: FakeStorageCall["op"], key?: TenantKey): Error | null {
    const index = failures.findIndex(
      (failure) =>
        failure.op === op &&
        failure.remaining > 0 &&
        (failure.key == null || failure.key === key),
    );
    if (index === -1) return null;
    const failure = failures[index];
    if (!failure) return null;
    failure.remaining -= 1;
    if (failure.remaining <= 0) failures.splice(index, 1);
    return failure.error ?? new Error(`injected ${op} failure`);
  }

  async function track<T>(
    op: FakeStorageCall["op"],
    key: TenantKey | undefined,
    run: () => Promise<T>,
  ): Promise<T> {
    calls.push({ op, key });
    const current = (inflight.get(op) ?? 0) + 1;
    inflight.set(op, current);
    maxInflight.set(op, Math.max(maxInflight.get(op) ?? 0, current));
    try {
      const wait = delays.get(op);
      if (wait) await sleep(wait);
      const failure = takeFailure(op, key);
      if (failure) throw failure;
      return await run();
    } finally {
      inflight.set(op, (inflight.get(op) ?? 1) - 1);
    }
  }

  return {
    calls,
    handles,
    created,
    openCount() {
      return open.size;
    },
    fail(failure) {
      failures.push({ ...failure, remaining: failure.times ?? 1 });
    },
    delay(op, ms) {
      delays.set(op, ms);
    },
    maxConcurrent(op) {
      return maxInflight.get(op) ?? 0;
    },
    async connect(key) {
      return track("connect", key, async () => {
        const handle: FakeHandle = { id: nextId, key, state: {} };
        nextId += 1;
        handles.push(handle);
        open.add(handle);
        return handle;
      });
    },
    async close(handle) {
      calls.push({ op: "close", key: handle.key, handleId: handle.id });
      const wait = delays.get("close");
      if (wait) await sleep(wait);
      const failure = takeFailure("close", handle.key);
      if (failure) throw failure;
      open.delete(handle);
    },
    async create(key) {
      await track("create", key, async () => {
        created.add(key);
      });
    },
    async migrate(key) {
      return track("migrate", key, async () => ({ applied: 1 }));
    },
    async drop(key) {
      await track("drop", key, async () => {
        created.delete(key);
      });
    },
    async withLock(key, fn) {
      calls.push({ op: "withLock", key });
      const prev = locks.get(key) ?? Promise.resolve();
      let release!: () => void;
      const gate = new Promise<void>((resolve) => {
        release = resolve;
      });
      locks.set(
        key,
        prev.then(() => gate),
      );
      await prev;
      try {
        const failure = takeFailure("withLock", key);
        if (failure) throw failure;
        return await fn();
      } finally {
        release();
      }
    },
  };
}

export function countCalls(
  storage: FakeTenantStorage,
  op: FakeStorageCall["op"],
  key?: TenantKey,
): number {
  return storage.calls.filter(
    (call) => call.op === op && (key == null || call.key === key),
  ).length;
}
