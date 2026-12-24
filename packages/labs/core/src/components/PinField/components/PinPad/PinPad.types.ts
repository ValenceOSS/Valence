type PinPadProps = {
  onDigit: (digit: string) => void;
  onDelete: () => void;
  deleteLabel: string;
  disabled?: boolean | undefined;
};

export type { PinPadProps };
