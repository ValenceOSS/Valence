import { useId, useRef, useState } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { CheckboxMark } from '@ValenceLabs/core/components/CheckboxMark/CheckboxMark';
import type { StepperChecklistProps } from '@ValenceLabs/core/components/Stepper/Stepper.types';
import './stepper-checklist.css';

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
      className={['v-checklist', className].filter(Boolean).join(' ')}
      onPointerLeave={() => setNear(null)}
    >
      <section ref={card} className="v-checklist-card" aria-label={label}>
        <header className="v-checklist-head">
          <span
            className="v-checklist-ring"
            ref={(el) =>
              el?.style.setProperty('--share', String(finished / Math.max(steps.length, 1)))
            }
            aria-hidden="true"
          />
          <span className="v-checklist-title">{label}</span>
          <span className="v-checklist-count">{countText(finished, steps.length)}</span>
        </header>
        <ol className="v-checklist-steps">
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
                  <span className="v-checklist-label">{step.label}</span>
                  <span className="sr-only">{isDone ? ', done' : ''}</span>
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
        className="v-checklist-preview"
        data-shown={shown !== undefined || undefined}
        aria-hidden="true"
        ref={(el) => {
          preview.current = el;
          el?.style.setProperty('--at', `${top}px`);
        }}
      >
        {shown === undefined ? null : (
          <div key={shown.value} className="v-checklist-preview-inner">
            {shown.picture === undefined ? null : (
              <div className="v-checklist-picture">{shown.picture}</div>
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
StepperChecklist.displayName = 'StepperChecklist';

export { StepperChecklist };
