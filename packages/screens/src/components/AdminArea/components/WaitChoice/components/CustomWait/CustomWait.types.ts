type CustomWaitProps = {
  label: string;
  value: number | null;
  most: number;
  hasFocusOnMount: boolean;
  onCommit: (minutes: number) => void;
};

export type { CustomWaitProps };
