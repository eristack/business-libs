import type { ReactNode } from "react";
import { Container } from "@/components/ui/container";
import { cn } from "@/lib/cn";

type LedgerErrorPageProps = {
  display: string;
  body: string;
  actions: ReactNode;
  className?: string;
};

function LedgerErrorPage({ display, body, actions, className }: LedgerErrorPageProps) {
  return (
    <Container className={cn("py-12 sm:py-20", className)}>
      <h1 id="ledger-error-title" className="type-display-xl text-foreground">
        {display}
      </h1>
      <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground">{body}</p>
      <nav
        aria-labelledby="ledger-error-title"
        className="mt-8 flex max-w-xl flex-wrap gap-x-6 gap-y-3"
      >
        {actions}
      </nav>
    </Container>
  );
}

export { LedgerErrorPage };