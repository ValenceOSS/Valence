type APinEntryProps = {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  onFull: (pin: string) => void;
  error: string | null;
  wrongs: number;
  isAccepted: boolean;
  isBusy: boolean;
  digits?: number;
  isShown?: boolean;
  canPaste?: boolean;
  corner?: { label: string; onPress: () => void } | undefined;
};

export type { APinEntryProps };
