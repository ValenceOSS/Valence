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
    <ol ref={list} className="v-stepper-list">
      {steps.map((step, i) => {
        const done = i < at;
        const current = i === at;
        return (
          <li
            key={step.value}
            className="v-stepper-step"
            style={{ animationDelay: `${i * 40}ms` }}
            data-done={done || undefined}
            data-current={current || undefined}
            aria-current={current ? 'step' : undefined}
          >
            {current ? <span ref={mark} className="v-stepper-wash" aria-hidden="true" /> : null}
            {i === steps.length - 1 ? null : (
              <span className="v-stepper-line" aria-hidden="true">
                <span className="v-stepper-line-fill" />
              </span>
            )}
            <span className="v-stepper-dot">
              <span className="v-stepper-number" aria-hidden={done || undefined}>
                {i + 1}
              </span>
              <Check className="v-stepper-tick" aria-hidden="true" />
              {done ? <span className="sr-only">{doneText}</span> : null}
            </span>
            <span className="v-stepper-words">
              <span className="v-stepper-label">{step.label}</span>
              {step.detail === undefined ? null : (
                <span className="v-stepper-detail">{step.detail}</span>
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
