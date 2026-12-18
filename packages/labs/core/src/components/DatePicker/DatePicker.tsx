import { CalendarDays, ChevronDown } from '@keyline-icons/react';
import { useState } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Calendar } from '@ValenceLabs/core/components/Calendar/Calendar';
import { Popover } from '@ValenceLabs/core/components/Popover/Popover';
import type { DatePickerProps } from './DatePicker.types';
import './date-picker.css';

/** A field that shows a chosen date, or asks for one, and opens a Calendar beside it to pick it, closing once a day is chosen. */
const DatePicker = ({
  label,
  value,
  defaultValue = null,
  onValueChange,
  placeholder = 'Pick a date',
  format = { dateStyle: 'medium' },
  size = 'md',
  locale,
  className,
  ...calendar
}: DatePickerProps) => {
  const [open, setOpen] = useState(false);
  const [inner, setInner] = useState<Date | null>(defaultValue);
  const chosen = value === undefined ? inner : value;
  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      label={label}
      align="start"
      className="v-datepicker-pop"
      trigger={
        <Button
          variant="secondary"
          size={size}
          morph={false}
          className={['v-datepicker', className].filter(Boolean).join(' ')}
          data-empty={chosen === null || undefined}
          aria-label={
            chosen === null
              ? label
              : `${label}, ${new Intl.DateTimeFormat(locale, { dateStyle: 'full' }).format(chosen)}`
          }
        >
          <CalendarDays className="v-datepicker-icon" aria-hidden="true" />
          <span className="v-datepicker-text">
            {chosen === null ? placeholder : new Intl.DateTimeFormat(locale, format).format(chosen)}
          </span>
          <ChevronDown className="v-datepicker-chevron" aria-hidden="true" />
        </Button>
      }
    >
      <Calendar
        {...calendar}
        label={label}
        locale={locale}
        value={chosen}
        onValueChange={(d) => {
          setInner(d);
          onValueChange?.(d);
          setOpen(false);
        }}
      />
    </Popover>
  );
};
DatePicker.displayName = 'DatePicker';

export { DatePicker };
