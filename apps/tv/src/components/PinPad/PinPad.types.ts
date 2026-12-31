type PinPadProps = {
  value: string;
  digits: number;
  onValueChange: (value: string) => void;
  onFull: (pin: string) => void;
  isWrong: boolean;
  isDisabled: boolean;
  hasPreferredFocus: boolean;
};

export type { PinPadProps };
