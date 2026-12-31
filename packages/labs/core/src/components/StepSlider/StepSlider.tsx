import { Slider as BaseSlider } from "@base-ui/react/slider";
import { useState } from "react";
import type { StepSliderProps } from "@ValenceLabs/core/components/StepSlider/StepSlider.types";
import { cn } from "@ValenceLabs/core/functions/cn";
import "@ValenceLabs/core/components/StepSlider/step-slider.css";

/** A choice between a few ordered steps, such as how hard to try, made by sliding along a rail of dots: the fill runs to the chosen step with a bar at its end, the step's name is told above and what it means below. */
const StepSlider = ({
  label,
  steps,
  value,
  defaultValue,
  onValueChange,
  className,
}: StepSliderProps) => {
  const [inner, setInner] = useState(defaultValue ?? steps[0]?.value ?? "");
  const chosen = value ?? inner;
  const at = Math.max(
    0,
    steps.findIndex((s) => s.value === chosen),
  );
  const step = steps[at];
  const last = Math.max(steps.length - 1, 1);
  return (
    <div
      className={cn(
        "flex w-full flex-col items-stretch gap-3.5 font-sans [--ss-h:44px] [--ss-pad:22px]",
        className,
      )}
    >
      <p
        className="m-0 overflow-hidden text-center text-(length:--text-lg) font-semibold text-text"
        aria-hidden="true"
      >
        <span
          key={step?.value}
          className="inline-block animate-[v-ss-name_0.22s_var(--ease-out)] motion-reduce:animate-none"
        >
          {step?.label}
        </span>
      </p>
      <BaseSlider.Root
        className="group/ss w-full"
        min={0}
        max={last}
        step={1}
        value={at}
        onValueChange={(next) => {
          const picked = steps[next];
          if (picked === undefined) return;
          setInner(picked.value);
          onValueChange?.(picked.value);
        }}
      >
        <BaseSlider.Control className="relative flex h-(--ss-h) cursor-pointer touch-none items-center rounded-[999px] bg-[color-mix(in_oklab,var(--color-text)_8%,transparent)] px-(--ss-pad) [corner-shape:round]">
          <BaseSlider.Track className="relative size-full">
            {steps.map((s, i) => (
              <span
                key={s.value}
                className="pointer-events-none absolute start-[calc(var(--at)*100%)] top-1/2 z-1 size-1 -translate-1/2 rounded-[50%] bg-[color-mix(in_oklab,var(--color-text)_40%,transparent)] transition-[background-color] duration-200 ease-(--ease-out) [corner-shape:round] data-chosen:opacity-0 data-filled:size-1.5 data-filled:bg-transparent data-filled:[box-shadow:inset_0_0_0_1.5px_color-mix(in_oklab,var(--color-surface)_70%,transparent)] rtl:translate-x-1/2"
                data-filled={i < at || undefined}
                data-chosen={i === at || undefined}
                ref={(el) => el?.style.setProperty("--at", String(i / last))}
                aria-hidden="true"
              />
            ))}
            <BaseSlider.Indicator className="absolute top-0 h-full bg-transparent transition-[width] duration-[0.28s] ease-(--ease-bounce) group-data-dragging/ss:transition-none motion-reduce:transition-none motion-reduce:duration-0 motion-reduce:ease-[ease] before:absolute before:inset-y-0 before:start-[calc(var(--ss-pad)*-1)] before:end-[calc(var(--ss-pad)*-1+4px)] before:min-w-[calc(var(--ss-pad)*2-4px)] before:rounded-[999px] before:bg-text before:[corner-shape:round] before:content-['']" />
            <BaseSlider.Thumb
              className="z-2 h-5 w-1 rounded-[2px] bg-surface outline-0 transition-[left,right] duration-[0.28s] ease-(--ease-bounce) group-data-dragging/ss:transition-none motion-reduce:transition-none motion-reduce:duration-0 motion-reduce:ease-[ease] has-focus-visible:[box-shadow:0_0_0_2px_var(--color-text),0_0_0_4px_var(--color-ring)]"
              aria-label={label}
              getAriaValueText={(_, i) => steps[i]?.label ?? ""}
            />
          </BaseSlider.Track>
        </BaseSlider.Control>
      </BaseSlider.Root>
      {step?.detail === undefined ? null : (
        <p
          className="m-0 mt-1.5 text-(length:--text-sm) leading-(--leading-normal) text-muted"
          aria-live="polite"
        >
          {step.detail}
        </p>
      )}
    </div>
  );
};
StepSlider.displayName = "StepSlider";

export { StepSlider };
