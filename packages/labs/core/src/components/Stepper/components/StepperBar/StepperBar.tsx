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
  <div className="flex flex-col gap-3 @min-[440px]:group-data-[shape=fits]/stepper:hidden">
    <div className="flex items-baseline justify-between gap-3">
      <span className="shrink-0 text-[12px] font-medium text-muted">
        {stepText(at + 1, steps.length)}
      </span>
      <span
        key={steps[at]?.value}
        className="animate-[v-stepper-name_0.3s_cubic-bezier(0.23,1,0.32,1)] overflow-hidden text-[14px] font-medium text-ellipsis whitespace-nowrap text-text motion-reduce:animate-none"
      >
        {steps[at]?.label}
      </span>
    </div>
    <div className="flex gap-1.5" aria-hidden="true">
      {steps.map((step, i) => (
        <span
          key={step.value}
          className="relative h-1 flex-1 overflow-hidden rounded-[999px] bg-wash"
        >
          <span
            className="absolute inset-0 origin-left rounded-[999px] bg-[color-mix(in_oklab,var(--color-text)_70%,transparent)] [scale:0_1] transition-[scale,background-color] duration-[0.4s,0.3s] ease-[cubic-bezier(0.23,1,0.32,1),ease] data-current:bg-primary data-done:[scale:1_1] rtl:origin-right motion-reduce:transition-[opacity]! motion-reduce:duration-[0.2s]! motion-reduce:ease-[ease]!"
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
