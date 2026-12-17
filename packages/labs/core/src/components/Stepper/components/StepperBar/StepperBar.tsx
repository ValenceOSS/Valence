import type { StepperStep } from '@ValenceLabs/core/components/Stepper/Stepper.types';

/** The compact stepper: which step of how many, its name, and a segment for each step that fills as you go. */
const StepperBar = ({
  steps,
  at,
  stepText,
}: {
  steps: readonly StepperStep[];
  at: number;
  stepText: (n: number, total: number) => string;
}) => (
  <div className="v-stepper-bar">
    <div className="v-stepper-head">
      <span className="v-stepper-count">{stepText(at + 1, steps.length)}</span>
      <span key={steps[at]?.value} className="v-stepper-name">
        {steps[at]?.label}
      </span>
    </div>
    <div className="v-stepper-segments" aria-hidden="true">
      {steps.map((step, i) => (
        <span key={step.value} className="v-stepper-segment">
          <span
            className="v-stepper-segment-fill"
            data-done={i <= at || undefined}
            data-current={i === at || undefined}
          />
        </span>
      ))}
    </div>
  </div>
);
StepperBar.displayName = 'StepperBar';

export { StepperBar };
