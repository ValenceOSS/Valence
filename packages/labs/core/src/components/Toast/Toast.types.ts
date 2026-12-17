type ToastTone = 'info' | 'worked' | 'failed' | 'working' | 'warning';

type ToastAction = { label: string; onPress: () => void };

type ToastData = {
  tone: ToastTone;
  tags?: readonly string[] | undefined;
  action?: ToastAction | undefined;
  countdown?: { seconds: number; lead: string };
  compact?: boolean | undefined;
  dismissLabel: string;
};

type Notice = {
  description?: string | undefined;
  action?: ToastAction | undefined;
  tags?: readonly string[] | undefined;
  countdown?: boolean | { lead: string };
  id?: string | undefined;
  where?: string | undefined;
  staysUntilDismissed?: boolean | undefined;
  compact?: boolean | undefined;
  dismissLabel?: string | undefined;
};

type ToasterProps = {
  where?: string | undefined;
  position?: 'bottom-right' | 'top-center' | undefined;
  limit?: number | undefined;
  label?: string | undefined;
  contained?: boolean | undefined;
};

export type { Notice, ToastAction, ToastData, ToasterProps, ToastTone };
