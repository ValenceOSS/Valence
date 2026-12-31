type PinFieldProps = {
  label: string;
  length?: number | undefined;
  value: string;
  onValueChange: (value: string) => void;
  onComplete?: ((pin: string) => void) | undefined;
  description?: string | undefined;
  error?: string | undefined;
  wrongs?: number | undefined;
  choosing?: boolean | undefined;
  disabled?: boolean | undefined;
  autoFocus?: boolean | undefined;
  keypad?: boolean | undefined;
  deleteLabel?: string | undefined;
  className?: string | undefined;
};

export type { PinFieldProps };
