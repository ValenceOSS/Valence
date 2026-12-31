import { cn } from "@ValenceLabs/core/functions/cn";
import { useId, useRef, useState } from "react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { CheckboxMark } from "@ValenceLabs/core/components/CheckboxMark/CheckboxMark";
import type { StepperChecklistProps } from "@ValenceLabs/core/components/Stepper/Stepper.types";
import "@ValenceLabs/core/components/StepperChecklist/stepper-checklist.css";

/** A getting-started checklist: a ring and count of how many steps are done over the steps themselves, and beside them a preview of the step pointed at or focused, saying what it does before it's pressed. */
const StepperChecklist = ({
  label,
  steps,
  done,
  onStart,
  countText = (n, total) => `${n} of ${total}`,
  className,
}: StepperChecklistProps) => {
  const id = useId();
  const [near, setNear] = useState<number | null>(null);
  const [top, setTop] = useState(0);
  const rows = useRef<(HTMLElement | null)[]>([]);
  const card = useRef<HTMLElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const finished = steps.filter((s) => done.includes(s.value)).length;
  const shown = near === null ? undefined : steps[near];
  const point = (at: number) => {
    setNear(at);
    const row = rows.current[at];
    const tall = preview.current?.offsetHeight || 220;
    const room = Math.max((card.current?.offsetHeight ?? 0) - tall, 0);
    const middle = (row?.offsetTop ?? 0) + (row?.offsetHeight ?? 0) / 2 - tall / 2;
    setTop(Math.min(Math.max(middle, 0), room));
  };
  return (
    <div
      className={cn("relative flex items-start gap-3 font-sans text-text", className)}
      onPointerLeave={() => setNear(null)}
    >
      <section
        ref={card}
        className="w-[260px] rounded-[calc(28px*var(--round))] bg-(--color-raised) p-1.5 [border:1px_solid_var(--color-border)] [box-shadow:var(--checklist-shadow)]"
        aria-label={label}
      >
        <header className="flex items-center gap-2.5 [padding:8px_10px_10px]">
          <span
            className="size-4 flex-none rounded-[50%] [corner-shape:round] bg-[conic-gradient(var(--color-accent)_calc(var(--share)*1turn),color-mix(in_oklab,var(--color-text)_16%,transparent)_0)] [mask:radial-gradient(farthest-side,transparent_calc(100%_-_3px),var(--color-black)_calc(100%_-_2.5px))] [transition:--share_0.4s_var(--ease-out)] motion-reduce:[transition:opacity_0.15s_ease]"
            ref={(el) =>
              el?.style.setProperty("--share", String(finished / Math.max(steps.length, 1)))
            }
            aria-hidden="true"
          />
          <span className="flex-1 text-[length:var(--text-sm)] font-semibold">{label}</span>
          <span className="text-[length:var(--text-xs)] text-muted tabular-nums">
            {countText(finished, steps.length)}
          </span>
        </header>
        <ol className="m-0 flex list-none flex-col gap-0.5 p-0 [&_.v-checklist-row.v-btn]:flex [&_.v-checklist-row.v-btn]:w-full [&_.v-checklist-row.v-btn]:items-center [&_.v-checklist-row.v-btn]:justify-start [&_.v-checklist-row.v-btn]:gap-2.5 [&_.v-checklist-row.v-btn]:rounded-[calc(20px*var(--round))] [&_.v-checklist-row.v-btn]:[padding:8px_10px] [&_.v-checklist-row.v-btn]:text-start [&_.v-checklist-row.v-btn]:text-[length:var(--text-sm)] [&_.v-checklist-row.v-btn]:[transition:background-color_0.15s_var(--ease-out)] [&_.v-checklist-row.v-btn[data-near]]:bg-wash [&_.v-checklist-row.v-btn:focus-visible]:[outline:2px_solid_var(--color-ring)] [&_.v-checklist-row.v-btn:focus-visible]:-outline-offset-2">
          {steps.map((step, at) => {
            const isDone = done.includes(step.value);
            return (
              <li
                key={step.value}
                ref={(el) => {
                  rows.current[at] = el;
                }}
              >
                <Button
                  variant="plain"
                  morph={false}
                  className="v-checklist-row"
                  data-done={isDone || undefined}
                  data-near={near === at || undefined}
                  aria-describedby={`${id}-${step.value}`}
                  onPointerEnter={() => point(at)}
                  onFocus={() => point(at)}
                  onBlur={() => setNear(null)}
                  onClick={() => onStart(step.value)}
                >
                  <CheckboxMark checked={isDone} shape="round" size="sm" />
                  <span className="[.v-checklist-row[data-done]_&]:text-muted [.v-checklist-row[data-done]_&]:line-through [.v-checklist-row[data-done]_&]:decoration-[color:color-mix(in_oklab,currentColor_50%,transparent)]">
                    {step.label}
                  </span>
                  <span className="sr-only">{isDone ? ", done" : ""}</span>
                </Button>
                <span id={`${id}-${step.value}`} className="sr-only">
                  {step.detail}
                </span>
              </li>
            );
          })}
        </ol>
      </section>
      <div
        className="pointer-events-none absolute top-0 w-60 [inset-inline-start:272px] [translate:0_var(--at,0px)] [scale:0.97] opacity-0 [transform-origin:left_center] [transition:translate_0.2s_var(--ease-out),opacity_0.15s_var(--ease-out),scale_0.15s_var(--ease-out)] data-shown:pointer-events-auto data-shown:[scale:1] data-shown:opacity-100 [@media(max-width:640px)]:hidden motion-reduce:[transition:opacity_0.15s_ease] [&_b]:text-[length:var(--text-sm)] [&_b]:font-semibold [&_p]:[margin:0_0_4px] [&_p]:text-[length:var(--text-xs)] [&_p]:leading-(--leading-normal) [&_p]:text-muted"
        data-shown={shown !== undefined || undefined}
        aria-hidden="true"
        ref={(el) => {
          preview.current = el;
          el?.style.setProperty("--at", `${top}px`);
        }}
      >
        {shown === undefined ? null : (
          <div
            key={shown.value}
            className="flex animate-[v-preview-in_0.18s_var(--ease-out)] flex-col items-start gap-1.5 rounded-[calc(24px*var(--round))] bg-(--color-raised) p-2.5 [border:1px_solid_var(--color-border)] [box-shadow:var(--checklist-shadow)] motion-reduce:animate-none"
          >
            {shown.picture === undefined ? null : (
              <div className="mb-1 aspect-[16/8] w-full overflow-hidden rounded-[calc(16px*var(--round))]">
                {shown.picture}
              </div>
            )}
            <b>{shown.label}</b>
            <p>{shown.detail}</p>
            <Button
              variant="secondary"
              size="sm"
              tabIndex={-1}
              onClick={() => onStart(shown.value)}
            >
              {shown.action}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};
StepperChecklist.displayName = "StepperChecklist";

export { StepperChecklist };
