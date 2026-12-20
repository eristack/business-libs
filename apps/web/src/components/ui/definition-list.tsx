import type * as React from "react";
import { cn } from "@/lib/cn";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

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
      className={cn("grid gap-4 sm:grid-cols-2", className)}
    >
      {items.map((item, index) => (
        <div key={item.term}>
          <Card className="h-full">
            <CardHeader className="p-5 pb-2">
              <CardTitle className="text-base text-foreground">
                {numbered ? (
                  <span className="flex items-baseline gap-2">
                    <span className="type-data text-muted tabular-nums">
                      {index + 1}
                    </span>
                    {item.term}
                  </span>
                ) : (
                  item.term
                )}
              </CardTitle>
              {item.aside ? (
                <p className="type-data text-muted">{item.aside}</p>
              ) : null}
            </CardHeader>
            <CardContent className="p-5 pt-0 text-[15px] leading-relaxed text-muted">
              {item.body}
            </CardContent>
          </Card>
        </div>
      ))}
    </dl>
  );
}

export { DefinitionList };