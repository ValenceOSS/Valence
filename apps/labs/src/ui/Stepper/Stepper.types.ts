type StepperStep = {
  value: string;
  label: string;
  detail?: string;
};

type StepperProps = {
  label: string;
  steps: readonly StepperStep[];
  current: string;
  shape?: 'fits' | 'list' | 'bar';
  stepText?: (number: number, total: number) => string;
  doneText?: string;
  className?: string;
};

export type { StepperProps, StepperStep };
