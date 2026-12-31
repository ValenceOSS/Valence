import { Check } from '@keyline-icons/react';
import { useRef } from 'react';
import { useGlide } from '@ValenceLabs/core/components/Sidebar/useGlide';
import type { StepperStep } from '@ValenceLabs/core/components/Stepper/Stepper.types';

/** The full stepper: every step in order, numbered until it's done and ticked after, with a wash that glides to the current one. */
const StepperList = ({
  steps,
  at,
  doneText,
}: {
  steps: readonly StepperStep[];
  at: number;
  doneText: string;
}) => {
  const list = useRef<HTMLOListElement>(null);
  const { mark } = useGlide(list, String(at));
  return (
    <ol
      ref={list}
      className="m-0 flex list-none flex-col p-0 group-data-[shape=fits]/stepper:hidden @min-[440px]:group-data-[shape=fits]/stepper:flex"
    >
      {steps.map((step, i) => {
        const done = i < at;
        const current = i === at;
        return (
          <li
            key={step.value}
            className="group/step relative isolate flex animate-[v-stepper-in_0.4s_cubic-bezier(0.23,1,0.32,1)_backwards] items-start gap-3.5 px-3 py-2.5 motion-reduce:animate-none"
            style={{ animationDelay: `${i * 40}ms` }}
            data-done={done || undefined}
            data-current={current || undefined}
            aria-current={current ? 'step' : undefined}
          >
            {current ? (
              <span
                ref={mark}
                className="absolute inset-0 -z-1 rounded-[calc(44px*var(--round))] bg-wash"
                aria-hidden="true"
              />
            ) : null}
            {i === steps.length - 1 ? null : (
              <span
                className="absolute start-6 top-[38px] h-[calc(100%-28px)] w-px overflow-hidden bg-border"
                aria-hidden="true"
              >
                <span className="absolute inset-0 origin-top bg-[color-mix(in_oklab,var(--color-text)_50%,transparent)] [scale:1_0] transition-[scale] duration-[0.4s] ease-[cubic-bezier(0.23,1,0.32,1)] group-data-done/step:[scale:1_1] motion-reduce:transition-[opacity]! motion-reduce:duration-[0.2s]! motion-reduce:ease-[ease]!" />
              </span>
            )}
            <span className="v-stepper-dot [corner-shape:round] relative grid size-6 shrink-0 place-items-center rounded-[999px] text-[11px] font-[650] text-muted tabular-nums [box-shadow:inset_0_0_0_1px_var(--color-border)] transition-[background-color,color,box-shadow] duration-[0.3s,0.3s,0.3s] ease-[ease,ease,ease] group-data-current/step:bg-[var(--ghost-mark,light-dark(var(--color-primary),var(--color-field)))] group-data-current/step:text-[var(--ghost-mark-on,light-dark(var(--color-on-primary),var(--color-text)))] group-data-current/step:[box-shadow:none] group-data-done/step:bg-text group-data-done/step:text-surface group-data-done/step:[box-shadow:none]">
              <span
                className="[grid-area:1/1] transition-[opacity,scale] duration-[0.2s,0.3s] ease-[ease,var(--bounce-ease)] group-data-done/step:opacity-0 motion-reduce:transition-[opacity]! motion-reduce:duration-[0.2s]! motion-reduce:ease-[ease]!"
                aria-hidden={done || undefined}
              >
                {i + 1}
              </span>
              <Check
                className="[grid-area:1/1] size-[13px] opacity-0 [scale:0.5] transition-[opacity,scale] duration-[0.2s,0.3s] ease-[ease,var(--bounce-ease)] group-data-done/step:opacity-100 group-data-done/step:delay-[0.05s] group-data-done/step:[scale:1] motion-reduce:transition-[opacity]! motion-reduce:duration-[0.2s]! motion-reduce:ease-[ease]!"
                aria-hidden="true"
              />
              {done ? <span className="sr-only">{doneText}</span> : null}
            </span>
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="text-[14px] leading-6 font-medium text-muted transition-[color] duration-[0.3s] ease-[ease] group-data-current/step:text-text group-data-done/step:text-[color-mix(in_oklab,var(--color-text)_80%,transparent)]">
                {step.label}
              </span>
              {step.detail === undefined ? null : (
                <span className="text-[12px] leading-[1.35] text-muted">{step.detail}</span>
              )}
            </span>
          </li>
        );
      })}
    </ol>
  );
};
StepperList.displayName = 'StepperList';

export { StepperList };
