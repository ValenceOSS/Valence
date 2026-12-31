import { NumberField as BaseNumberField } from "@base-ui/react/number-field";
import { Minus, Plus } from "@keyline-icons/react";
import { useMemo, useState } from "react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { RollingText } from "@ValenceLabs/core/components/NumberField/components/RollingText/RollingText";
import type { NumberFieldProps } from "@ValenceLabs/core/components/NumberField/NumberField.types";
import "@ValenceLabs/core/components/NumberField/number-field.css";
import { cn } from "@ValenceLabs/core/functions/cn";
import { rollStyles } from "@ValenceLabs/core/components/NumberField/rollStyles";

/** A number set a step at a time between a least and a most: minus and plus on either side, the value between them rolling to its new digits, optionally written as something else such as a duration, with a ring of how far along it is and ready values beneath. */
const NumberField = ({
  label,
  value,
  defaultValue,
  onValueChange,
  min,
  max,
  step = 1,
  largeStep,
  format,
  ring = false,
  presets,
  lessLabel = "Less",
  moreLabel = "More",
  size = "md",
  className,
}: NumberFieldProps) => {
  const [inner, setInner] = useState(defaultValue ?? min);
  const [typing, setTyping] = useState(false);
  const shown = value ?? inner;
  const set = (next: number) => {
    const kept = Math.min(max, Math.max(min, next));
    setInner(kept);
    onValueChange?.(kept);
  };
  const share = (shown - min) / Math.max(max - min, 1);
  const text = format === undefined ? String(shown) : format(shown);
  const widest = useMemo(() => {
    const all = new Set<string>();
    const gap = Math.max(step, (max - min) / 400);
    for (let n = min; n <= max; n += gap)
      all.add(format === undefined ? String(Math.round(n)) : format(Math.round(n)));
    all.add(format === undefined ? String(max) : format(max));
    const most = Math.max(...[...all].map((t) => t.length));
    return [...all].filter((t) => t.length >= most - 1).slice(-6);
  }, [min, max, step, format]);
  return (
    <div
      className={cn(
        "inline-flex flex-col items-center gap-3 font-sans [--num-size:26px] data-[size=lg]:[--num-size:34px]",
        className,
      )}
      data-size={size}
    >
      <BaseNumberField.Root
        className="contents"
        value={shown}
        min={min}
        max={max}
        step={step}
        largeStep={largeStep}
        onValueChange={(next) => {
          if (next !== null) set(next);
        }}
      >
        <BaseNumberField.Group
          className="flex items-center gap-2 rounded-[999px] bg-field p-1.5 [corner-shape:round] has-[.v-num-input:focus-visible]:[box-shadow:0_0_0_2px_var(--color-ring)]"
          aria-label={label}
        >
          <BaseNumberField.Decrement
            render={
              <Button
                variant="ghost"
                shape="pill"
                size={size === "lg" ? "lg" : "md"}
                icon={Minus}
                label={lessLabel}
                tooltip={false}
              />
            }
          />
          <span className="flex min-w-[9ch] items-center justify-center gap-2.5 px-1">
            {ring ? (
              <span
                className="flex-none size-[22px] rounded-[50%] [corner-shape:round] bg-[conic-gradient(var(--color-accent)_calc(var(--share)*1turn),color-mix(in_oklab,var(--color-text)_14%,transparent)_0)] [mask:radial-gradient(farthest-side,transparent_calc(100%-4px),var(--color-black)_calc(100%-3.5px))] transition-[--share] duration-[0.22s] ease-(--ease-out) motion-reduce:[transition:none]"
                ref={(el) => el?.style.setProperty("--share", String(share))}
                aria-hidden="true"
              />
            ) : null}
            <span className="relative grid place-items-center *:[grid-area:1/1]">
              <BaseNumberField.Input
                className="v-num-input absolute inset-0 w-full m-0 p-0 border-0 bg-transparent [outline:0] [font-family:inherit] [font-style:inherit] [line-height:inherit] text-(length:--num-size) font-semibold text-center text-transparent caret-transparent tabular-nums data-typing:static data-typing:w-[6ch] data-typing:text-text data-typing:caret-accent"
                aria-label={label}
                aria-valuetext={format === undefined ? undefined : text}
                data-typing={typing || undefined}
                onKeyDown={(event) => {
                  if (/^\d$/.test(event.key)) setTyping(true);
                  if (event.key === "Enter" || event.key === "Escape") setTyping(false);
                }}
                onBlur={() => setTyping(false)}
              />
              {widest.map((t) => (
                <span key={t} className={cn(rollStyles(), "invisible")} aria-hidden="true">
                  {t}
                </span>
              ))}
              {typing ? null : <RollingText text={text} value={shown} />}
            </span>
          </span>
          <BaseNumberField.Increment
            render={
              <Button
                variant="ghost"
                shape="pill"
                size={size === "lg" ? "lg" : "md"}
                icon={Plus}
                label={moreLabel}
                tooltip={false}
              />
            }
          />
        </BaseNumberField.Group>
      </BaseNumberField.Root>
      {presets === undefined ? null : (
        <div
          className="flex flex-wrap justify-center gap-1 [&_.v-btn[data-pressed]]:bg-wash [&_.v-btn[data-pressed]]:text-text"
          role="group"
          aria-label={`Ready values for ${label.toLowerCase()}`}
        >
          {presets.map((p) => (
            <Button
              key={p.value}
              variant="ghost"
              size="sm"
              pressed={p.value === shown}
              onClick={() => set(p.value)}
            >
              {p.label}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
};
NumberField.displayName = "NumberField";

export { NumberField };
