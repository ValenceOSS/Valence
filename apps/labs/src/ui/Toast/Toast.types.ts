type ToastTone = 'info' | 'worked' | 'failed' | 'working' | 'warning';

type ToastAction = { label: string; onPress: () => void };

type ToastData = {
  tone: ToastTone;
  tags?: readonly string[];
  action?: ToastAction;
  countdown?: { seconds: number; lead: string };
  compact?: boolean;
  dismissLabel: string;
};

type Notice = {
  description?: string;
  action?: ToastAction;
  tags?: readonly string[];
  countdown?: boolean | { lead: string };
  id?: string;
  where?: string;
  staysUntilDismissed?: boolean;
  compact?: boolean;
  dismissLabel?: string;
};

type ToasterProps = {
  where?: string;
  position?: 'bottom-right' | 'top-center';
  limit?: number;
  label?: string;
  contained?: boolean;
};

export type { Notice, ToastAction, ToastData, ToasterProps, ToastTone };
