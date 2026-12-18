import type { ReactNode } from 'react';

type StepperStep = {
  value: string;
  label: string;
  detail?: string | undefined;
};

type StepperProps = {
  label: string;
  steps: readonly StepperStep[];
  current: string;
  shape?: 'fits' | 'list' | 'bar' | undefined;
  stepText?: ((number: number, total: number) => string) | undefined;
  doneText?: string | undefined;
  className?: string | undefined;
};

type ChecklistStep = {
  value: string;
  label: string;
  detail: string;
  action: string;
  picture?: ReactNode | undefined;
};

type StepperChecklistProps = {
  label: string;
  steps: readonly ChecklistStep[];
  done: readonly string[];
  onStart: (value: string) => void;
  countText?: ((done: number, total: number) => string) | undefined;
  className?: string | undefined;
};

export type { ChecklistStep, StepperChecklistProps, StepperProps, StepperStep };
