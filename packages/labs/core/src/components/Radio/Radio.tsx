import { Radio as BaseRadio } from "@base-ui/react/radio";
import { Check } from "@keyline-icons/react";
import { useId } from "react";
import { useRadioLook } from "@ValenceLabs/core/components/RadioGroup/useRadioLook";
import { cn } from "@ValenceLabs/core/functions/cn";
import type { RadioProps } from "@ValenceLabs/core/components/RadioGroup/RadioGroup.types";
import { radioCardStyles } from "@ValenceLabs/core/components/Radio/radioCardStyles";
import { radioCheckStyles } from "@ValenceLabs/core/components/Radio/radioCheckStyles";
import { radioDotStyles } from "@ValenceLabs/core/components/Radio/radioDotStyles";
import { radioItemStyles } from "@ValenceLabs/core/components/Radio/radioItemStyles";
import { radioPictureStyles } from "@ValenceLabs/core/components/Radio/radioPictureStyles";
import { radioStyles } from "@ValenceLabs/core/components/Radio/radioStyles";
import { radioSwatchStyles } from "@ValenceLabs/core/components/Radio/radioSwatchStyles";

/** One option of a RadioGroup, drawn in the group's look. */
const Radio = ({ value, label, description, aside, picture, colour, disabled }: RadioProps) => {
  const look = useRadioLook();
  const descId = useId();
  const labelId = useId();
  const described = description === undefined ? {} : { "aria-describedby": descId };
  if (look === "swatches") {
    return (
      <BaseRadio.Root
        value={value}
        disabled={disabled}
        className={radioSwatchStyles()}
        aria-label={label}
        title={label}
        style={picture === undefined ? { backgroundColor: colour ?? value } : undefined}
      >
        {picture === undefined ? null : (
          <span className="v-radio-swatch-picture absolute inset-0 grid overflow-hidden rounded-[calc(8px*var(--round))] *:size-full">
            {picture}
          </span>
        )}
        <BaseRadio.Indicator
          className="v-radio-swatch-ring absolute -inset-1 rounded-[calc(12px*var(--round))] opacity-0 [box-shadow:0_0_0_2px_var(--color-text)] [transform:scale(0.7)] transition-[transform,opacity] duration-[0.15s,0.15s] ease-[ease-out,ease] data-checked:opacity-100 data-checked:[transform:scale(1)] data-checked:duration-[0.35s,0.1s] data-checked:ease-[var(--bounce-ease),ease] motion-reduce:transition-[opacity]! motion-reduce:duration-[0.15s]! motion-reduce:ease-[ease]!"
          keepMounted
        />
      </BaseRadio.Root>
    );
  }
  if (look === "pictures") {
    return (
      <BaseRadio.Root
        value={value}
        disabled={disabled}
        className={radioPictureStyles()}
        aria-label={label}
        {...described}
      >
        <span
          className="v-radio-picture-face relative grid place-items-center transition-[transform,opacity] duration-[var(--bounce-dur),0.2s] ease-[var(--bounce-ease),ease] group-not-data-checked/pic:opacity-70 pointer-fine:group-hover/pic:group-not-data-disabled/pic:[transform:scale(1.05)] pointer-fine:group-hover/pic:opacity-100 group-active/pic:group-not-data-disabled/pic:[transform:scale(0.94)] motion-reduce:transition-[opacity]"
          aria-hidden="true"
        >
          {picture ?? (colour === undefined ? null : <span style={{ background: colour }} />)}
          <BaseRadio.Indicator
            className="v-radio-picture-check [corner-shape:round] absolute -end-0.5 -bottom-0.5 grid size-5 place-items-center rounded-[50%] bg-[var(--ghost-mark,light-dark(var(--color-primary),var(--color-field)))] text-[var(--ghost-mark-on,light-dark(var(--color-on-primary),var(--color-text)))] opacity-0 [box-shadow:0_0_0_2.5px_var(--color-surface)] [transform:scale(0.5)] transition-[transform,opacity] duration-[0.15s,0.15s] ease-[ease-out,ease] data-checked:opacity-100 data-checked:[transform:scale(1)] data-checked:duration-[0.35s,0.1s] data-checked:ease-[var(--bounce-ease),ease] motion-reduce:transition-[opacity]! [&>svg]:size-3"
            keepMounted
          >
            <Check aria-hidden="true" />
          </BaseRadio.Indicator>
        </span>
        <span
          aria-hidden="true"
          className="truncate text-center text-xs text-muted transition-colors group-data-checked/pic:font-medium group-data-checked/pic:text-text"
        >
          {label}
        </span>
        {description === undefined ? null : (
          <span id={descId} className="sr-only">
            {description}
          </span>
        )}
      </BaseRadio.Root>
    );
  }
  if (look === "cards") {
    return (
      <BaseRadio.Root
        value={value}
        disabled={disabled}
        className={radioCardStyles()}
        aria-label={label}
        {...described}
      >
        <span
          className="v-radio-card-picture [corner-shape:round] relative grid aspect-square w-full place-items-center overflow-hidden rounded-[calc(32px*var(--round))] bg-raised *:size-full"
          aria-hidden="true"
        >
          {picture ?? (colour === undefined ? null : <span style={{ background: colour }} />)}
        </span>
        <span
          aria-hidden="true"
          className="truncate px-0.5 text-center text-[11px] leading-4 text-muted transition-colors group-data-checked/card:font-medium group-data-checked/card:text-text"
        >
          {label}
        </span>
        {description === undefined ? null : (
          <span id={descId} className="sr-only">
            {description}
          </span>
        )}
      </BaseRadio.Root>
    );
  }
  if (look === "rows" || look === "tiles") {
    return (
      <BaseRadio.Root
        value={value}
        disabled={disabled}
        className={radioItemStyles({ look })}
        data-look={look}
        {...described}
      >
        {picture === undefined ? null : (
          <span
            className={cn(
              "v-radio-picture grid flex-none [&>svg]:size-[22px]",
              look === "tiles"
                ? "items-center justify-items-start self-stretch"
                : "place-items-center",
            )}
            aria-hidden="true"
          >
            {picture}
          </span>
        )}
        <span className={cn("grid min-w-0 gap-0.5 text-start", look === "rows" && "flex-1")}>
          <span className="font-medium">{label}</span>
          {description === undefined ? null : (
            <span
              id={descId}
              className="text-[length:calc(var(--fs)*0.88)] leading-[1.4] text-muted"
            >
              {description}
            </span>
          )}
        </span>
        {aside === undefined ? null : (
          <span
            className={cn(
              "text-[length:calc(var(--fs)*0.92)] text-muted tabular-nums",
              look === "tiles" && "mt-auto",
            )}
          >
            {aside}
          </span>
        )}
        <BaseRadio.Indicator className={radioCheckStyles({ look })} keepMounted>
          <Check aria-hidden="true" />
        </BaseRadio.Indicator>
      </BaseRadio.Root>
    );
  }
  return (
    <label
      className={radioStyles({ described: description !== undefined })}
      data-disabled={disabled || undefined}
    >
      <BaseRadio.Root
        value={value}
        disabled={disabled}
        className={radioDotStyles({ described: description !== undefined })}
        aria-labelledby={labelId}
        {...described}
      >
        <BaseRadio.Indicator
          className="v-radio-pip [corner-shape:round] size-[40%] rounded-[50%] bg-[var(--ghost-mark-on,light-dark(var(--color-on-primary),var(--color-text)))] [transform:scale(0)] transition-[transform] duration-[0.15s] ease-[ease-out] data-checked:[transform:scale(1)] data-checked:duration-[0.35s] data-checked:ease-(--bounce-ease) motion-reduce:transition-[opacity]! motion-reduce:duration-[0.15s]! motion-reduce:ease-[ease]!"
          keepMounted
        />
      </BaseRadio.Root>
      <span className="grid min-w-0 gap-0.5 text-start">
        <span id={labelId} className="font-medium">
          {label}
        </span>
        {description === undefined ? null : (
          <span id={descId} className="text-[length:calc(var(--fs)*0.88)] leading-[1.4] text-muted">
            {description}
          </span>
        )}
      </span>
    </label>
  );
};
Radio.displayName = "Radio";

export { Radio };
