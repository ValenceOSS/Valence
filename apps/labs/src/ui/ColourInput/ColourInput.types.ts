type ColourInputProps = {
  value?: string;
  defaultValue?: string;
  onValueChange?: (hex: string) => void;
  presets?: readonly string[];
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  shape?: 'rounded' | 'pill';
  shadow?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  name?: string;
  placeholder?: string;
  className?: string;
  'aria-label'?: string;
};

export type { ColourInputProps };
