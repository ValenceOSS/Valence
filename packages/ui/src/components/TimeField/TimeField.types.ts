type TimeFieldProps = {
  label: string;
  value: number;
  onChange: (minuteOfDay: number) => void;
  error?: string;
  step?: number;
  hourCycle?: 'h12' | 'h23';
  className?: string;
};

export type { TimeFieldProps };
