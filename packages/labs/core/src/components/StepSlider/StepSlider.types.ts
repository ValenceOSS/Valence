type SliderStep = { value: string; label: string; detail?: string | undefined };

type StepSliderProps = {
  label: string;
  steps: readonly SliderStep[];
  value?: string | undefined;
  defaultValue?: string | undefined;
  onValueChange?: ((value: string) => void) | undefined;
  className?: string | undefined;
};

export type { SliderStep, StepSliderProps };
