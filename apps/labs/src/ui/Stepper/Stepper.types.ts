import type { ReactNode } from 'react';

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

type ChecklistStep = {
  value: string;
  label: string;
  detail: string;
  action: string;
  picture?: ReactNode;
};

type StepperChecklistProps = {
  label: string;
  steps: readonly ChecklistStep[];
  done: readonly string[];
  onStart: (value: string) => void;
  countText?: (done: number, total: number) => string;
  className?: string;
};

export type { ChecklistStep, StepperChecklistProps, StepperProps, StepperStep };
