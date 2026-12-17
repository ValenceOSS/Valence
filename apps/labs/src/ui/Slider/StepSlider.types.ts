type SliderStep = { value: string; label: string; detail?: string };

type StepSliderProps = {
  label: string;
  steps: readonly SliderStep[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  className?: string;
};

export type { SliderStep, StepSliderProps };
