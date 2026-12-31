import type { ListProps } from "@ValenceLabs/core/components/List/List.types";
import { cn } from "@ValenceLabs/core/functions/cn";

/** Stacks rows with a hairline between them and nothing around them, so a panel of settings or facts reads as one continuous thing. */
const List = ({ children, inset = false, className }: ListProps) => (
  <div
    className={cn(
      "v-list @container flex flex-col font-sans text-text [&>.v-list-row+.v-list-row]:[border-top:1px_solid_var(--color-border)] data-inset:[&>.v-list-row]:px-4 data-inset:[&>.v-list-row:first-child]:pt-3.5 data-inset:[&>.v-list-row:last-child]:pb-3.5 data-inset:[&>.v-list-heading]:px-4 data-inset:[&>.v-list-heading:first-child]:pt-3 data-inset:[&>.v-list-note]:px-4 data-inset:[&>.v-list-note:last-child]:pb-3",
      className,
    )}
    data-inset={inset ? "" : undefined}
  >
    {children}
  </div>
);
List.displayName = "List";

export { List };
