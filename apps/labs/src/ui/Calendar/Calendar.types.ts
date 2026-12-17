type CalendarProps = {
  label: string;
  value?: Date | null;
  defaultValue?: Date | null;
  onValueChange?: (value: Date) => void;
  month?: Date;
  min?: Date;
  max?: Date;
  disabled?: (day: Date) => boolean;
  locale?: string;
  weekStartsOn?: 0 | 1;
  pickers?: boolean;
  className?: string;
};

export type { CalendarProps };
