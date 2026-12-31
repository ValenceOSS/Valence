import { StepperBar } from "@ValenceLabs/core/components/Stepper/components/StepperBar/StepperBar";
import { StepperList } from "@ValenceLabs/core/components/Stepper/components/StepperList/StepperList";
import type { StepperProps } from "@ValenceLabs/core/components/Stepper/Stepper.types";
import { cn } from "@ValenceLabs/core/functions/cn";
import "@ValenceLabs/core/components/Stepper/stepper.css";

const stepOf = (n: number, total: number) => `Step ${n} of ${total}`;

/** Shows how far through a set of steps someone is, as a list where there's room and a bar where there isn't. */
const Stepper = ({
  label,
  steps,
  current,
  shape = "fits",
  stepText = stepOf,
  doneText = "done",
  className,
}: StepperProps) => {
  const at = Math.max(
    0,
    steps.findIndex((s) => s.value === current),
  );
  return (
    <nav
      aria-label={label}
      className={cn("group/stepper @container font-sans", className)}
      data-shape={shape}
    >
      {shape === "list" ? null : <StepperBar steps={steps} at={at} stepText={stepText} />}
      {shape === "bar" ? null : <StepperList steps={steps} at={at} doneText={doneText} />}
    </nav>
  );
};
Stepper.displayName = "Stepper";

export { Stepper };
