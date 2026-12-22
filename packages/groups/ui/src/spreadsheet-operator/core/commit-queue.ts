/**
 * Serialises optimistic-locking writes coming from fast keyboard entry.
 *
 * Each task receives the newest known document `version` (from the last
 * response or the last refetch) so Enter → next cell → Enter never sends a
 * stale `expectedVersion` while the previous PATCH is still in flight.
 */
export type VersionedTask<Result> = (
  expectedVersion: number,
) => Promise<{ version: number; result: Result }>;

export type VersionedQueue<Result> = {
  /** Enqueue a write; resolves with the task result or `undefined` on failure. */
  enqueue(task: VersionedTask<Result>): Promise<Result | undefined>;
  /** Merge a version observed elsewhere (query refetch). Never moves backwards. */
  observeVersion(version: number): void;
  readonly version: number;
  readonly pending: number;
};

export type VersionedQueueOptions<Result> = {
  initialVersion: number;
  onError?: (error: unknown) => void;
  onSettled?: (result: Result | undefined, pending: number) => void;
  onPendingChange?: (pending: number) => void;
};

export function createVersionedQueue<Result>(
  options: VersionedQueueOptions<Result>,
): VersionedQueue<Result> {
  let version = options.initialVersion;
  let pending = 0;
  let tail: Promise<unknown> = Promise.resolve();

  const setPending = (next: number) => {
    pending = next;
    options.onPendingChange?.(next);
  };

  return {
    get version() {
      return version;
    },
    get pending() {
      return pending;
    },
    observeVersion(next) {
      if (Number.isFinite(next) && next > version) version = next;
    },
    enqueue(task) {
      setPending(pending + 1);
      const run = tail.then(async () => {
        try {
          const outcome = await task(version);
          if (Number.isFinite(outcome.version) && outcome.version > version) {
            version = outcome.version;
          }
          return outcome.result;
        } catch (error) {
          options.onError?.(error);
          return undefined;
        } finally {
          setPending(pending - 1);
        }
      });
      tail = run;
      return run.then((result) => {
        options.onSettled?.(result, pending);
        return result;
      });
    },
  };
}
