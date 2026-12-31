import { Icon } from "@ValenceUI/Icon";
import { Check as CheckIcon, Minus as MinusIcon } from "@keyline-icons/react";
import { useId } from "react";
import * as RadixCheckbox from "@radix-ui/react-checkbox";
import { cn } from "@ValenceUI/cn";
import type { CheckboxProps } from "@ValenceUI/Checkbox.types";

/**
 * A labelled checkbox, for a choice that is part of a form rather than one that takes effect at
 * once — a switch is the control for that. Built on the headless primitive, which supplies the
 * keyboard interaction and the ARIA wiring that are expensive to get right and dangerous to get
 * wrong. The box and its words are one label, so pressing the words ticks it, as a browser's own
 * checkbox does.
 *
 * @param label - What ticking it means.
 * @param isLabelHidden - Whether the label is only read out, for a box whose row already says what
 *   it is, such as one choosing a row of a table.
 * @param description - A qualification the label would be worse for carrying, shown beneath it.
 * @param checked - Whether it is ticked, for a caller holding the state.
 * @param isMixed - Whether it stands for several things that do not agree, which a tick would
 *   misstate — some of the rows beneath a "select all" are chosen and some are not.
 * @param defaultChecked - Whether it starts ticked, for a caller that would rather not.
 * @param disabled - Whether it can be changed at all.
 * @param onCheckedChange - Told the new state when it changes.
 * @param className - Extra classes for the caller's own layout.
 */
const Checkbox = ({
  label,
  isLabelHidden = false,
  description,
  checked,
  isMixed = false,
  defaultChecked,
  disabled = false,
  onCheckedChange,
  className,
}: CheckboxProps) => {
  const boxId = useId();
  const labelId = useId();
  const describedId = useId();

  return (
    <label
      htmlFor={boxId}
      className={cn(
        "inline-flex gap-2 text-text",
        description === undefined ? "items-center" : "items-start",
        disabled ? "cursor-not-allowed" : "cursor-pointer",
        className,
      )}
    >
      <RadixCheckbox.Root
        id={boxId}
        {...(isMixed
          ? { checked: "indeterminate" as const }
          : checked === undefined
            ? {}
            : { checked })}
        {...(defaultChecked === undefined ? {} : { defaultChecked })}
        {...(onCheckedChange === undefined ? {} : { onCheckedChange })}
        disabled={disabled}
        aria-labelledby={labelId}
        {...(description === undefined ? {} : { "aria-describedby": describedId })}
        data-slot="checkbox"
        className={cn(
          "relative flex size-[1.125rem] shrink-0 items-center justify-center rounded-[0.3125rem] border border-[var(--surface-divider)]",
          "coarse:after:absolute coarse:after:-inset-3 coarse:after:content-['']",
          "bg-[var(--surface-hover)] outline-none hover:border-text-muted",
          "transition-colors duration-[var(--duration-instant)] ease-[var(--ease-out)]",
          "motion-reduce:transition-none",
          "focus-visible:focus-ring",
          "data-[state=checked]:border-primary data-[state=checked]:bg-primary",
          "data-[state=indeterminate]:border-primary data-[state=indeterminate]:bg-primary",
          "disabled:cursor-not-allowed disabled:opacity-50",
        )}
      >
        <RadixCheckbox.Indicator className="flex text-primary-foreground animate-in zoom-in-75 duration-[var(--duration-instant)] motion-reduce:animate-none">
          <Icon of={isMixed ? MinusIcon : CheckIcon} size={14} />
        </RadixCheckbox.Indicator>
      </RadixCheckbox.Root>
      {description === undefined ? (
        <span id={labelId} className={isLabelHidden ? "sr-only" : undefined}>
          {label}
        </span>
      ) : (
        <span className="flex flex-col gap-0.5">
          <span id={labelId} className={isLabelHidden ? "sr-only" : undefined}>
            {label}
          </span>
          <span id={describedId} className="text-xs text-text-muted">
            {description}
          </span>
        </span>
      )}
    </label>
  );
};

Checkbox.displayName = "Checkbox";

export { Checkbox };
