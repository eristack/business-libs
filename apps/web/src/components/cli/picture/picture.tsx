"use client";

import * as React from "react";
import { flowsOf, type NodeId } from "@/lib/cli/flows";
import { useCli } from "../cli-context";
import { FlowList, FlowSteps, PartDetails } from "./inspector";
import { Scene } from "./scene";

type Showing = { flow: string; step: number } | { part: NodeId } | null;

export function Picture() {
  const { picks } = useCli();
  const [showing, setShowing] = React.useState<Showing>(null);

  const following = showing && "flow" in showing ? showing : null;
  const part = showing && "part" in showing ? showing.part : null;
  // A choice can take the request away, or one of its steps.
  const flow = following ? (flowsOf(picks).find((item) => item.id === following.flow) ?? null) : null;
  const at = flow && following ? Math.min(following.step, flow.steps.length - 1) : 0;
  const details = React.useRef<HTMLElement>(null);
  /** Below 1280px the details are under the picture, out of sight. */
  const select = (id: NodeId) => {
    setShowing({ part: id });
    if (window.matchMedia("(max-width: 1279px)").matches) details.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const start = (id: string) => setShowing({ flow: id, step: 0 });
  const back = () => setShowing(null);

  return (
    <div className="xl:grid xl:h-full xl:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="overflow-y-auto xl:min-h-0 [scrollbar-width:thin]">
        <Scene
          selected={part}
          active={flow ? { from: flow.steps[at - 1]?.at ?? null, to: flow.steps[at]!.at } : null}
          onSelect={select}
        />
      </div>
      <aside
        ref={details}
        className="scroll-mt-20 border-t border-border p-4 md:p-5 xl:min-h-0 xl:overflow-y-auto xl:border-l xl:border-t-0 [scrollbar-width:thin]"
      >
        {flow ? (
          <FlowSteps flow={flow} at={at} onBack={back} onStep={(step) => setShowing({ flow: flow.id, step })} />
        ) : part ? (
          <PartDetails id={part} onBack={back} onStart={start} />
        ) : (
          <FlowList onStart={start} />
        )}
      </aside>
    </div>
  );
}
