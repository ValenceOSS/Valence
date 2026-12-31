type CalendarProps = {
  label: string;
  value?: Date | null | undefined;
  defaultValue?: Date | null | undefined;
  onValueChange?: ((value: Date) => void) | undefined;
  month?: Date | undefined;
  min?: Date | undefined;
  max?: Date | undefined;
  disabled?: ((day: Date) => boolean) | undefined;
  locale?: string | undefined;
  weekStartsOn?: 0 | 1 | undefined;
  pickers?: boolean | undefined;
  className?: string | undefined;
};

export type { CalendarProps };
