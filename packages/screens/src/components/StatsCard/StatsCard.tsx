import { Card } from "@ValenceLabs/core/components/Card/Card";
import { cn } from "@ValenceLabs/core/functions/cn";
import type { StatsCardProps } from "@ValenceScreens/components/StatsCard/StatsCard.types";

/**
 * A titled group of facts in the statistics panel, drawn as a card like any other: the name on the
 * shell, the facts on the panel set into it, laid out as a two-column list of name and value.
 *
 * @param name - What this group of facts is about.
 * @param children - The facts.
 * @param className - Extra classes for the caller's own layout.
 */
const StatsCard = ({ name, children, className }: StatsCardProps) => (
  <Card look="raised" title={name} compact padding="none" className={cn("min-w-0", className)}>
    <dl className="grid flex-1 grid-cols-[auto_minmax(0,1fr)] content-start gap-x-3 gap-y-1.5 p-2.5">
      {children}
    </dl>
  </Card>
);

StatsCard.displayName = "StatsCard";

export { StatsCard };
