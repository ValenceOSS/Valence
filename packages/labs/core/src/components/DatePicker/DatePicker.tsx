import { CalendarDays, ChevronDown } from "@keyline-icons/react";
import { useState } from "react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Calendar } from "@ValenceLabs/core/components/Calendar/Calendar";
import { Popover } from "@ValenceLabs/core/components/Popover/Popover";
import type { DatePickerProps } from "@ValenceLabs/core/components/DatePicker/DatePicker.types";
import { cn } from "@ValenceLabs/core/functions/cn";

/** A field that shows a chosen date, or asks for one, and opens a Calendar beside it to pick it, closing once a day is chosen. */
const DatePicker = ({
  label,
  value,
  defaultValue = null,
  onValueChange,
  placeholder = "Pick a date",
  format = { dateStyle: "medium" },
  size = "md",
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
      className="[&_.v-popover-body]:p-1.5"
      trigger={
        <Button
          variant="secondary"
          size={size}
          morph={false}
          className={cn(
            "min-w-[220px] justify-start gap-2 [&>.v-btn-text]:flex [&>.v-btn-text]:w-full [&>.v-btn-text]:items-center [&>.v-btn-text]:gap-2",
            className,
          )}
          data-empty={chosen === null || undefined}
          aria-label={
            chosen === null
              ? label
              : `${label}, ${new Intl.DateTimeFormat(locale, { dateStyle: "full" }).format(chosen)}`
          }
        >
          <CalendarDays className="size-4 flex-none text-muted" aria-hidden="true" />
          <span className="flex-1 text-start in-data-empty:text-muted">
            {chosen === null ? placeholder : new Intl.DateTimeFormat(locale, format).format(chosen)}
          </span>
          <ChevronDown
            className="size-4 flex-none text-muted transition-[rotate] duration-200 ease-(--ease-out) in-data-popup-open:rotate-180"
            aria-hidden="true"
          />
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
DatePicker.displayName = "DatePicker";

export { DatePicker };
