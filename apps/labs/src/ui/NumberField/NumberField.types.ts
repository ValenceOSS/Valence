type NumberPreset = { label: string; value: number };

type NumberFieldProps = {
  label: string;
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  largeStep?: number;
  format?: (value: number) => string;
  ring?: boolean;
  presets?: readonly NumberPreset[];
  lessLabel?: string;
  moreLabel?: string;
  size?: 'md' | 'lg';
  className?: string;
};

export type { NumberFieldProps, NumberPreset };
