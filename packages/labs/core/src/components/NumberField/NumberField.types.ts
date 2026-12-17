type NumberPreset = { label: string; value: number };

type NumberFieldProps = {
  label: string;
  value?: number | undefined;
  defaultValue?: number | undefined;
  onValueChange?: ((value: number) => void) | undefined;
  min: number;
  max: number;
  step?: number | undefined;
  largeStep?: number | undefined;
  format?: ((value: number) => string) | undefined;
  ring?: boolean | undefined;
  presets?: readonly NumberPreset[] | undefined;
  lessLabel?: string | undefined;
  moreLabel?: string | undefined;
  size?: 'md' | 'lg' | undefined;
  className?: string | undefined;
};

export type { NumberFieldProps, NumberPreset };
