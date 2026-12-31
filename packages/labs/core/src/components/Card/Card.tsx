import { Button } from "@ValenceLabs/core/components/Button/Button";
import { useId } from "react";
import type { CardProps } from "@ValenceLabs/core/components/Card/Card.types";
import { cn } from "@ValenceLabs/core/functions/cn";
import { cardStyles } from "@ValenceLabs/core/components/Card/cardStyles";

/** The surface things sit on, in one of five finishes, with an optional heading and actions held above its content. */
const Card = ({
  children,
  look = "shell",
  title,
  actions,
  tabs,
  padding = "md",
  compact = false,
  highlighted = false,
  onPress,
  label,
  className,
}: CardProps) => {
  const heading = useId();
  const headed = title !== undefined || actions !== undefined || tabs !== undefined;
  const body =
    children === undefined ? null : (
      <div
        className="v-card-body min-w-0 [--inner-r:var(--r)] data-[padding=sm]:[--inner-r:max(calc(var(--r)_-_12px),6px)] data-[padding=md]:[--inner-r:max(calc(var(--r)_-_16px),6px)] data-[padding=lg]:[--inner-r:max(calc(var(--r)_-_24px),6px)] data-[padding=sm]:p-3 data-[padding=md]:p-4 data-[padding=lg]:p-6 [.v-card[data-look=shell]>&]:flex-1 [.v-card[data-look=shell]>&]:rounded-(--r) [.v-card[data-look=shell]>&]:bg-(--color-raised) [.v-card[data-look=shell]>&]:[box-shadow:var(--card-shell-shadow)] [.v-card-head[data-tabbed]+&]:mt-2 [.v-card-head+&[data-padding]:not([data-padding=none])]:pt-0 [.v-card[data-look=shell]>.v-card-head+&[data-padding=sm]]:pt-3 [.v-card[data-look=shell]>.v-card-head+&[data-padding=md]]:pt-4 [.v-card[data-look=shell]>.v-card-head+&[data-padding=lg]]:pt-6"
        data-padding={padding}
      >
        {children}
      </div>
    );
  const head = headed ? (
    <header
      className="v-card-head grid gap-1 [padding:8px_8px_8px_16px] data-tabbed:pb-0 [.v-card[data-look=shell]>&_.v-tab-list[data-look=underline]]:[box-shadow:none]! [.v-card[data-look=shell]>&]:[padding:4px_4px_8px_12px] [.v-card[data-look=shell]>&[data-tabbed]]:pb-0"
      data-tabbed={tabs === undefined ? undefined : ""}
    >
      {title === undefined && actions === undefined ? null : (
        <div className="flex min-h-6 flex-wrap items-center justify-between [gap:8px_12px] [.v-card[data-look=shell]>.v-card-head_&]:min-h-8 [.v-card[data-compact]_&]:min-h-7">
          {title === undefined ? null : (
            <h3
              id={heading}
              className="v-card-title m-0 min-w-0 flex-[1_1_auto] truncate font-sans text-[14px] leading-5 font-semibold tracking-[0] [.v-card[data-look=shell]_&]:text-[13px] [.v-card[data-look=shell]_&]:font-medium [.v-card[data-look=shell]_&]:text-muted [.v-card[data-compact]_&&]:text-[12px]"
            >
              {title}
            </h3>
          )}
          {actions === undefined ? null : (
            <div className="v-card-actions flex flex-none items-center gap-1">{actions}</div>
          )}
        </div>
      )}
      {tabs === undefined ? null : <div className="[margin-right:8px]">{tabs}</div>}
    </header>
  ) : null;
  const look_ = {
    "data-look": look,
    "data-compact": compact ? "" : undefined,
    "data-highlighted": highlighted ? "" : undefined,
  };
  const classes = cn(cardStyles(), className);
  if (onPress !== undefined) {
    return (
      <Button
        variant="plain"
        morph={false}
        tooltip={false}
        className={classes}
        {...look_}
        data-pressable=""
        aria-label={label}
        onClick={onPress}
      >
        {head}
        {body}
      </Button>
    );
  }
  return (
    <section
      className={classes}
      {...look_}
      aria-labelledby={title === undefined ? undefined : heading}
      aria-label={title === undefined ? label : undefined}
    >
      {head}
      {body}
    </section>
  );
};
Card.displayName = "Card";

export { Card };
