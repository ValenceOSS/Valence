import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import { useId } from "react";
import { CheckboxTick } from "@ValenceLabs/core/components/Checkbox/components/CheckboxTick/CheckboxTick";
import type { CheckboxProps } from "@ValenceLabs/core/components/Checkbox/Checkbox.types";
import { cn } from "@ValenceLabs/core/functions/cn";
import "@ValenceLabs/core/components/Checkbox/checkbox.css";
import { checkBoxStyles } from "@ValenceLabs/core/components/Checkbox/checkBoxStyles";
import { checkStyles } from "@ValenceLabs/core/components/Checkbox/checkStyles";

/** A labelled box to tick, for a choice that's part of a form, drawing its tick on as it's ticked and a dash when it stands for a mix. */
const Checkbox = ({
  label,
  description,
  hideLabel = false,
  size = "md",
  look = "plain",
  className,
  ...rest
}: CheckboxProps) => {
  const descId = useId();
  const described = description !== undefined;
  return (
    <label
      className={cn(checkStyles({ size, look, described, mark: false }), className)}
      data-size={size}
      data-look={look}
      data-disabled={rest.disabled || undefined}
      data-parent={rest.parent || undefined}
    >
      <BaseCheckbox.Root
        {...rest}
        className={checkBoxStyles({ shape: "box", described })}
        {...(description === undefined ? {} : { "aria-describedby": descId })}
      >
        <BaseCheckbox.Indicator
          className="group/ind grid size-full [&_svg]:size-full [&_svg]:fill-none [&_svg]:stroke-current [&_svg]:[stroke-linecap:round] [&_svg]:[stroke-linejoin:round] [&_svg]:[stroke-width:2.2]"
          keepMounted
        >
          <CheckboxTick />
        </BaseCheckbox.Indicator>
      </BaseCheckbox.Root>
      {label === undefined && description === undefined ? null : (
        <span
          className={cn(
            "grid min-w-0 gap-0.5",
            look === "card" && "-order-1 flex-1",
            hideLabel && "sr-only",
          )}
        >
          {label === undefined ? null : <span className="font-medium">{label}</span>}
          {description === undefined ? null : (
            <span
              id={descId}
              className="text-[length:calc(var(--fs)*0.88)] leading-[1.4] text-muted"
            >
              {description}
            </span>
          )}
        </span>
      )}
    </label>
  );
};
Checkbox.displayName = "Checkbox";

export { Checkbox };
