import { Switch as BaseSwitch } from "@base-ui/react/switch";
import { useId, useState } from "react";
import type { SwitchProps } from "@ValenceLabs/core/components/Switch/Switch.types";
import { cn } from "@ValenceLabs/core/functions/cn";
import "@ValenceLabs/core/components/Switch/switch.css";
import { switchKnobStyles } from "@ValenceLabs/core/components/Switch/switchKnobStyles";
import { switchStyles } from "@ValenceLabs/core/components/Switch/switchStyles";
import { switchTrackStyles } from "@ValenceLabs/core/components/Switch/switchTrackStyles";

/** One setting that's on or off and takes effect at once, its long knob stretching as it slides and settling when it arrives. */
const Switch = ({
  label,
  description,
  hideLabel = false,
  icon: Icon,
  size = "xs",
  look = "plain",
  tone = "page",
  className,
  onCheckedChange,
  ...rest
}: SwitchProps) => {
  const descId = useId();
  const [moves, setMoves] = useState(0);
  const described = description !== undefined;
  return (
    <label
      className={cn(switchStyles({ size, tone, look, described }), className)}
      data-size={size}
      data-look={look}
      data-tone={tone}
      data-disabled={rest.disabled || undefined}
    >
      {Icon === undefined ? null : (
        <Icon className="size-[18px] flex-none text-muted" aria-hidden="true" />
      )}
      {label === undefined && description === undefined ? null : (
        <span
          className={cn("grid min-w-0 gap-0.5", look === "row" && "flex-1", hideLabel && "sr-only")}
        >
          {label === undefined ? null : <span className="font-medium">{label}</span>}
          {description === undefined ? null : (
            <span
              id={descId}
              aria-hidden="true"
              className={cn(
                "text-[length:calc(var(--fs)*0.88)] leading-[1.4] text-muted",
                tone === "overlay" && "text-[color:var(--switch-overlay-desc)]",
              )}
            >
              {description}
            </span>
          )}
        </span>
      )}
      <BaseSwitch.Root
        {...rest}
        className={switchTrackStyles({ first: look === "plain", described })}
        onCheckedChange={(checked, details) => {
          setMoves((m) => m + 1);
          onCheckedChange?.(checked, details);
        }}
        {...(description === undefined ? {} : { "aria-describedby": descId })}
      >
        <BaseSwitch.Thumb
          className={switchKnobStyles()}
          data-moved={moves === 0 ? undefined : moves % 2 === 0 ? "b" : "a"}
        />
      </BaseSwitch.Root>
    </label>
  );
};
Switch.displayName = "Switch";

export { Switch };
