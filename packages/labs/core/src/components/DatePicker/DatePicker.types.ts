import type { CalendarProps } from '@ValenceLabs/core/components/Calendar/Calendar.types';

type DatePickerProps = Omit<CalendarProps, 'className' | 'month'> & {
  placeholder?: string | undefined;
  format?: Intl.DateTimeFormatOptions | undefined;
  size?: 'sm' | 'md' | 'lg' | undefined;
  className?: string | undefined;
};

export type { DatePickerProps };
