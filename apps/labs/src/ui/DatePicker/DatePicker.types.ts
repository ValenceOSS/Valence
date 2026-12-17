import type { CalendarProps } from '../Calendar/Calendar.types';

type DatePickerProps = Omit<CalendarProps, 'className' | 'month'> & {
  placeholder?: string;
  format?: Intl.DateTimeFormatOptions;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
};

export type { DatePickerProps };
