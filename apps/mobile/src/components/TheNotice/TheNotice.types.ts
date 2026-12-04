type TheNoticeProps = {
  says: string;
  onDismiss: () => void;
  action?: { label: string; onPress: () => void };
};

export type { TheNoticeProps };
