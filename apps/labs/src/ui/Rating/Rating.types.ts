type RatingProps = {
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number | null) => void;
  max?: number;
  size?: 'sm' | 'md' | 'lg';
  readOnly?: boolean;
  disabled?: boolean;
  clearable?: boolean;
  required?: boolean;
  name?: string;
  className?: string;
  'aria-label'?: string;
};

export type { RatingProps };
