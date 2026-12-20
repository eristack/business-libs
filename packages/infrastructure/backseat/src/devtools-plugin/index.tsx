"use client";

import type { TanStackDevtoolsReactPlugin } from "@tanstack/react-devtools";
import type { Backseat } from "../core/types.js";
import { BackseatProvider } from "../react/context.js";
import { BackseatDevtools } from "../react/devtools.js";

/**
 * TanStack Devtools plugin that mounts the existing Backseat data panel.
 */
export function backseatDevtoolsPlugin(backseat: Backseat): TanStackDevtoolsReactPlugin {
  return {
    id: "eristack-backseat",
    name: "Backseat",
    defaultOpen: false,
    render: (
      <BackseatProvider backseat={backseat}>
        <BackseatDevtools defaultOpen />
      </BackseatProvider>
    ),
  };
}

export type { TanStackDevtoolsReactPlugin };