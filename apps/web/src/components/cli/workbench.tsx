"use client";

import { CommandBar } from "./command-bar";
import { Rail } from "./rail";
import { Stage } from "./stage";

export function Workbench() {
  return (
    <div className="mx-auto w-full max-w-[1400px] px-3 md:px-6">
      <div className="cli-workbench overflow-hidden rounded-[var(--radius-card)] border border-border bg-surface">
        <Stage className="cli-workbench__stage" />
        <Rail className="cli-workbench__rail" />
        <CommandBar className="cli-workbench__command" />
      </div>
    </div>
  );
}
