import type * as React from "react";
import { cn } from "@/lib/cn";

export type DefinitionListItem = {
  term: string;
  body: React.ReactNode;
  aside?: React.ReactNode;
};

type DefinitionListProps = {
  items: DefinitionListItem[];
  numbered?: boolean;
  className?: string;
};

function DefinitionList({
  items,
  numbered = false,
  className,
}: DefinitionListProps) {
  return (
    <dl
      data-slot="definition-list"
      className={cn("divide-y divide-border", className)}
    >
      {items.map((item, index) => (
        <div
          key={item.term}
          className="grid grid-cols-1 gap-4 py-5 sm:grid-cols-12 sm:gap-6"
        >
          <dt className="sm:col-span-3">
            {numbered ? (
              <span className="type-display-m text-muted tabular-nums">
                {index + 1}
              </span>
            ) : (
              <span className="type-display-m text-foreground">{item.term}</span>
            )}
          </dt>
          <dd className="text-base leading-relaxed text-muted sm:col-span-6">
            {item.body}
          </dd>
          {item.aside ? (
            <dd className="type-data sm:col-span-3 sm:text-right">{item.aside}</dd>
          ) : null}
        </div>
      ))}
    </dl>
  );
}

export { DefinitionList };