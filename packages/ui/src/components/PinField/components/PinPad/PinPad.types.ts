type PinPadProps = {
  onDigit: (digit: string) => void;
  onDelete: () => void;
  isDisabled: boolean;
};

export type { PinPadProps };
