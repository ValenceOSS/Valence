type TheNoticeProps = {
  says: string;
  isFormatted?: boolean;
  onDismiss: () => void;
  action?: { label: string; onPress: () => void };
};

export type { TheNoticeProps };
