import { Collapsible } from '@base-ui/react/collapsible';
import { ChevronRight, CircleAlert, CircleCheck, CircleDashed } from '@keyline-icons/react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Spinner } from '@ValenceLabs/core/components/Spinner/Spinner';
import type { TraceProps, TraceStatus, TraceStep } from './Trace.types';
import './trace.css';

const SAID: Record<TraceStatus, string> = {
  done: 'Done',
  running: 'Under way',
  failed: 'Failed',
  waiting: 'Waiting',
  note: '',
};

/** The mark at the head of a step: a spinner while it runs, otherwise its own icon or one for how it went. */
const StepMark = ({ step }: { step: TraceStep }) => {
  if (step.status === 'running') return <Spinner label={SAID.running} size="xs" />;
  const Mark =
    step.icon ??
    (step.status === 'failed'
      ? CircleAlert
      : step.status === 'waiting'
        ? CircleDashed
        : CircleCheck);
  return <Mark className="v-trace-icon" aria-hidden="true" />;
};
StepMark.displayName = 'StepMark';

/** What was done to reach something, a step to a line: how each went, marked at its head, and what it found folded beneath it, opened with the chevron; or, joined, a run of steps tied by a line, like a request making its way to the library. */
const Trace = ({ label, steps, look = 'log', statusText = SAID, className }: TraceProps) => (
  <ol
    className={['v-trace', className].filter(Boolean).join(' ')}
    data-look={look}
    aria-label={label}
  >
    {steps.map((step, at) => {
      const said = statusText[step.status];
      const head = (
        <>
          <span className="v-trace-mark">
            <StepMark step={step} />
          </span>
          <span className="v-trace-label">{step.label}</span>
          {said === '' ? null : <span className="sr-only">{`, ${said}`}</span>}
        </>
      );
      return (
        <li
          key={step.id}
          className="v-trace-step"
          data-status={step.status}
          style={{ animationDelay: `${Math.min(at, 8) * 60}ms` }}
        >
          {step.detail === undefined || look === 'joined' ? (
            <div className="v-trace-head">{head}</div>
          ) : (
            <Collapsible.Root defaultOpen={step.defaultOpen}>
              <Collapsible.Trigger
                render={
                  <Button variant="plain" morph={false} className="v-trace-head v-trace-toggle" />
                }
              >
                {head}
                <ChevronRight className="v-trace-chevron" aria-hidden="true" />
              </Collapsible.Trigger>
              <Collapsible.Panel className="v-trace-panel">
                <div className="v-trace-detail">{step.detail}</div>
              </Collapsible.Panel>
            </Collapsible.Root>
          )}
        </li>
      );
    })}
  </ol>
);
Trace.displayName = 'Trace';

export { Trace };
