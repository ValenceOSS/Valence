import { Toggle as BaseToggle } from "@base-ui/react/toggle";
import { useToggleGroup } from "@ValenceLabs/core/components/ToggleGroup/useToggleGroup";
import type { ToggleProps } from "@ValenceLabs/core/components/Toggle/Toggle.types";
import { buttonStyles } from "@ValenceLabs/core/components/Button/buttonStyles";
import { cn } from "@ValenceLabs/core/functions/cn";
import { segmentStyles } from "@ValenceLabs/core/components/ToggleGroup/segmentStyles";

/** A button that stays pressed until pressed again, alone or as one choice in a ToggleGroup. */
const Toggle = ({
  value,
  pressed,
  defaultPressed,
  onPressedChange,
  icon: Icon,
  pressedIcon: Pressed,
  label,
  variant = "ghost",
  size,
  shape = "rounded",
  disabled,
  children,
  className,
  ...rest
}: ToggleProps) => {
  const group = useToggleGroup();
  const hasText = children !== undefined && children !== null && children !== false;
  const segment = group?.look === "segmented";
  return (
    <BaseToggle
      {...rest}
      className={cn(
        segment
          ? segmentStyles()
          : buttonStyles({
              variant,
              size: size ?? group?.size ?? "md",
              shape,
              iconOnly: !hasText && Icon !== undefined,
            }),
        className,
      )}
      data-variant={segment ? undefined : variant}
      data-size={size ?? group?.size ?? "md"}
      data-shape={segment ? undefined : shape}
      data-icon-only={!hasText && Icon !== undefined ? "" : undefined}
      aria-label={hasText ? rest["aria-label"] : (label ?? rest["aria-label"])}
      disabled={disabled}
      {...(value === undefined ? {} : { value })}
      {...(pressed === undefined ? {} : { pressed })}
      {...(defaultPressed === undefined ? {} : { defaultPressed })}
      {...(onPressedChange === undefined
        ? {}
        : { onPressedChange: (next: boolean) => onPressedChange(next) })}
    >
      {Icon && Pressed ? (
        <>
          <Icon className="v-ic [[data-pressed]>&]:hidden" aria-hidden="true" />
          <Pressed className="v-ic hidden [[data-pressed]>&]:block" aria-hidden="true" />
        </>
      ) : Icon ? (
        <Icon className="v-ic" aria-hidden="true" />
      ) : null}
      {hasText ? <span>{children}</span> : null}
    </BaseToggle>
  );
};
Toggle.displayName = "Toggle";

export { Toggle };
