type ColourInputProps = {
  value?: string | undefined;
  defaultValue?: string | undefined;
  onValueChange?: ((hex: string) => void) | undefined;
  presets?: readonly string[] | undefined;
  look?: 'field' | 'swatch' | undefined;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | undefined;
  shape?: 'rounded' | 'pill' | undefined;
  shadow?: boolean | undefined;
  disabled?: boolean | undefined;
  readOnly?: boolean | undefined;
  required?: boolean | undefined;
  name?: string | undefined;
  placeholder?: string | undefined;
  className?: string | undefined;
  'aria-label'?: string;
};

type Hsv = { hue: number; saturation: number; brightness: number };

export type { ColourInputProps, Hsv };
