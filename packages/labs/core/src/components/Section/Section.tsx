import { useId } from "react";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import type { SectionProps } from "@ValenceLabs/core/components/Section/Section.types";
import { cn } from "@ValenceLabs/core/functions/cn";

/** A part of a page with a heading, laid flat on the page with no box of its own, so it's never a card and can't end up as a card inside one. */
const Section = ({
  title,
  actions,
  tabs,
  children,
  size = "quiet",
  inset = false,
  className,
}: SectionProps) => {
  const heading = useId();
  const shelf = size === "shelf";
  const drawnActions = (
    <div className="flex flex-wrap items-center gap-2 [&_a]:inline-flex [&_a]:items-center [&_a]:gap-0.5 [&_a]:whitespace-nowrap">
      {actions}
    </div>
  );

  return (
    <section
      aria-labelledby={heading}
      className={cn("flex min-w-0 flex-col gap-3 font-sans text-text", shelf && "gap-4", className)}
      data-size={size}
    >
      <header
        className={cn(
          "grid gap-1 border-b border-b-border",
          tabs !== undefined && "gap-0.5",
          shelf && "border-b-0",
        )}
        data-tabbed={tabs === undefined ? undefined : ""}
      >
        <div
          className={cn(
            "flex min-h-8 flex-wrap items-center justify-between gap-2 pb-1.5",
            (tabs !== undefined || shelf) && "pb-0",
          )}
        >
          <h2
            id={heading}
            className={cn(
              "m-0 font-sans text-xs leading-4 font-medium tracking-normal text-muted",
              shelf && "text-[20px] leading-7 font-semibold tracking-[-0.01em] text-text",
            )}
          >
            {title}
          </h2>
          {actions === undefined || tabs !== undefined ? null : drawnActions}
        </div>
        {tabs === undefined ? null : (
          <div className="-mb-px flex items-end justify-between gap-2">
            <div className="min-w-0">{tabs}</div>
            {actions === undefined ? null : <div className="pb-1.5">{drawnActions}</div>}
          </div>
        )}
      </header>
      {inset ? (
        <Card look="well" padding="sm" className="min-h-0 flex-1">
          {children}
        </Card>
      ) : (
        children
      )}
    </section>
  );
};
Section.displayName = "Section";

export { Section };
