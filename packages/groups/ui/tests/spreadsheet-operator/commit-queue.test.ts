import { describe, expect, it, vi } from "vitest";
import { createVersionedQueue } from "../../src/spreadsheet-operator/index.js";

describe("createVersionedQueue", () => {
  it("runs tasks serially and bumps version from each outcome", async () => {
    const order: string[] = [];
    const queue = createVersionedQueue<{ n: number }>({ initialVersion: 1 });

    const first = queue.enqueue(async (expectedVersion) => {
      order.push(`a:${expectedVersion}`);
      await new Promise((resolve) => setTimeout(resolve, 5));
      return { version: 2, result: { n: 1 } };
    });
    const second = queue.enqueue(async (expectedVersion) => {
      order.push(`b:${expectedVersion}`);
      return { version: 3, result: { n: 2 } };
    });

    await expect(first).resolves.toEqual({ n: 1 });
    await expect(second).resolves.toEqual({ n: 2 });
    expect(order).toEqual(["a:1", "b:2"]);
    expect(queue.version).toBe(3);
  });

  it("observeVersion only moves forward", () => {
    const queue = createVersionedQueue({ initialVersion: 4 });
    queue.observeVersion(3);
    expect(queue.version).toBe(4);
    queue.observeVersion(7);
    expect(queue.version).toBe(7);
  });

  it("calls onError and still runs later commits after a failure", async () => {
    const onError = vi.fn();
    const order: string[] = [];
    const queue = createVersionedQueue<{ n: number }>({
      initialVersion: 1,
      onError,
    });
    const first = queue.enqueue(async (expectedVersion) => {
      order.push(`a:${expectedVersion}`);
      throw new Error("boom");
    });
    const second = queue.enqueue(async (expectedVersion) => {
      order.push(`b:${expectedVersion}`);
      return { version: 2, result: { n: 2 } };
    });
    await expect(first).resolves.toBeUndefined();
    await expect(second).resolves.toEqual({ n: 2 });
    expect(onError).toHaveBeenCalledOnce();
    expect(order).toEqual(["a:1", "b:1"]);
    expect(queue.version).toBe(2);
  });
});
