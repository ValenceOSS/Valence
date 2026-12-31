type PinFieldProps = {
  label: string;
  digits: number;
  value: string;
  onValueChange: (value: string) => void;
  onFull?: (pin: string) => void;
  description?: string;
  error?: string;
  wrongs?: number;
  isNew?: boolean;
  isDisabled?: boolean;
  hasFocusOnMount?: boolean;
  className?: string;
};

export type { PinFieldProps };
