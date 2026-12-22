import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./guard.js";
import { reduceSkeleton } from "./pure/skeleton.js";

export type SkeletonTarget = Page | Locator;

function isPage(target: SkeletonTarget): target is Page {
  return typeof (target as Page).goto === "function";
}

function skeletonLocator(target: SkeletonTarget): Locator {
  if (!isPage(target)) return target;
  return target.locator("main").or(target.locator("body")).first();
}

/** Snapshot a reduced aria skeleton. Baselines are platform-free (`snapshotSuffix = ""`). */
export async function expectSkeleton(
  target: SkeletonTarget,
  name: string,
): Promise<void> {
  const info = test.info();
  info.snapshotSuffix = "";
  const aria = await skeletonLocator(target).ariaSnapshot();
  const skeleton = reduceSkeleton(aria);
  expect.soft(skeleton, name).toMatchSnapshot(name);
}
