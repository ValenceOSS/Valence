type APinPadProps = {
  onDigit: (digit: string) => void;
  onDelete: () => void;
  onClear: () => void;
  isDisabled: boolean;
  onPaste?: () => void;
  corner?: { label: string; onPress: () => void } | undefined;
};

export type { APinPadProps };
