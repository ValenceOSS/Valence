type RatingProps = {
  value?: number | null | undefined;
  defaultValue?: number | null | undefined;
  onValueChange?: (value: number | null) => void;
  max?: number | undefined;
  size?: 'sm' | 'md' | 'lg' | undefined;
  readOnly?: boolean | undefined;
  disabled?: boolean | undefined;
  clearable?: boolean | undefined;
  required?: boolean | undefined;
  name?: string | undefined;
  className?: string | undefined;
  'aria-label'?: string;
};

export type { RatingProps };
