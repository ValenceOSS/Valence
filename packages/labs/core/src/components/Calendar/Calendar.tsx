import { ChevronLeft, ChevronRight } from '@keyline-icons/react';
import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Select } from '@ValenceLabs/core/components/Select/Select';
import { SelectItem } from '@ValenceLabs/core/components/SelectItem/SelectItem';
import { sameDay } from './sameDay';
import type { CalendarProps } from './Calendar.types';
import './calendar.css';

const dayOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const firstOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);

/** A month of days to pick one from: the month and year chosen from lists or stepped with the arrows beside them, and the days a grid walked with the arrow keys, Page Up and Page Down for a month, Home and End for the week. */
const Calendar = ({
  label,
  value,
  defaultValue = null,
  onValueChange,
  month,
  min,
  max,
  disabled,
  locale,
  weekStartsOn = 1,
  pickers = true,
  className,
}: CalendarProps) => {
  const [inner, setInner] = useState<Date | null>(defaultValue);
  const chosen = value === undefined ? inner : value;
  const today = dayOf(new Date());
  const [focus, setFocus] = useState(() => dayOf(chosen ?? month ?? today));
  const [shown, setShown] = useState(() => firstOf(chosen ?? month ?? today));
  const grid = useRef<HTMLDivElement>(null);
  const monthName = useMemo(() => new Intl.DateTimeFormat(locale, { month: 'long' }), [locale]);
  const shortMonth = useMemo(() => new Intl.DateTimeFormat(locale, { month: 'short' }), [locale]);
  const weekday = useMemo(() => new Intl.DateTimeFormat(locale, { weekday: 'short' }), [locale]);
  const fullDay = useMemo(() => new Intl.DateTimeFormat(locale, { dateStyle: 'full' }), [locale]);
  const headline = useMemo(
    () => new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }),
    [locale],
  );
  const out = (d: Date) =>
    (min !== undefined && d < dayOf(min)) ||
    (max !== undefined && d > dayOf(max)) ||
    (disabled?.(d) ?? false);
  const lead = (shown.getDay() - weekStartsOn + 7) % 7;
  const start = addDays(shown, -lead);
  const days = Array.from({ length: 42 }, (_, i) => addDays(start, i));
  const weeks = Array.from({ length: 6 }, (_, w) => days.slice(w * 7, w * 7 + 7)).filter((week) =>
    week.some((d) => d.getMonth() === shown.getMonth()),
  );
  const first = Math.min(min?.getFullYear() ?? today.getFullYear() - 100, shown.getFullYear());
  const last = Math.max(max?.getFullYear() ?? today.getFullYear() + 10, shown.getFullYear());
  const years = Array.from({ length: last - first + 1 }, (_, i) => last - i);
  const goTo = (next: Date) => {
    setShown(firstOf(next));
    setFocus(dayOf(next));
  };
  const move = (next: Date) => {
    goTo(next);
    requestAnimationFrame(() => grid.current?.querySelector<HTMLElement>('[data-focus]')?.focus());
  };
  const pick = (d: Date) => {
    if (out(d)) return;
    setInner(d);
    setFocus(d);
    if (d.getMonth() !== shown.getMonth()) setShown(firstOf(d));
    onValueChange?.(d);
  };
  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl' ? -1 : 1;
    const at = (focus.getDay() - weekStartsOn + 7) % 7;
    const next =
      event.key === 'ArrowRight'
        ? addDays(focus, rtl)
        : event.key === 'ArrowLeft'
          ? addDays(focus, -rtl)
          : event.key === 'ArrowDown'
            ? addDays(focus, 7)
            : event.key === 'ArrowUp'
              ? addDays(focus, -7)
              : event.key === 'Home'
                ? addDays(focus, -at)
                : event.key === 'End'
                  ? addDays(focus, 6 - at)
                  : event.key === 'PageDown'
                    ? new Date(
                        focus.getFullYear(),
                        focus.getMonth() + (event.shiftKey ? 12 : 1),
                        focus.getDate(),
                      )
                    : event.key === 'PageUp'
                      ? new Date(
                          focus.getFullYear(),
                          focus.getMonth() - (event.shiftKey ? 12 : 1),
                          focus.getDate(),
                        )
                      : null;
    if (next === null) return;
    event.preventDefault();
    move(next);
  };
  const step = (by: number) => goTo(new Date(shown.getFullYear(), shown.getMonth() + by, 1));
  return (
    <div className={['v-cal', className].filter(Boolean).join(' ')} role="group" aria-label={label}>
      <div className="v-cal-head">
        <Button
          variant="ghost"
          size="sm"
          icon={ChevronLeft}
          label="Previous month"
          className="v-cal-step"
          onClick={() => step(-1)}
        />
        {pickers ? (
          <div className="v-cal-pickers">
            <Select
              size="sm"
              aria-label="Month"
              value={String(shown.getMonth())}
              onValueChange={(m) => m !== null && goTo(new Date(shown.getFullYear(), Number(m), 1))}
            >
              {Array.from({ length: 12 }, (_, m) => (
                <SelectItem key={m} value={String(m)}>
                  {shortMonth.format(new Date(2000, m, 1))}
                </SelectItem>
              ))}
            </Select>
            <Select
              size="sm"
              aria-label="Year"
              value={String(shown.getFullYear())}
              onValueChange={(y) => y !== null && goTo(new Date(Number(y), shown.getMonth(), 1))}
            >
              {years.map((y) => (
                <SelectItem key={y} value={String(y)}>
                  {String(y)}
                </SelectItem>
              ))}
            </Select>
          </div>
        ) : (
          <p className="v-cal-title" aria-live="polite">
            {headline.format(shown)}
          </p>
        )}
        <Button
          variant="ghost"
          size="sm"
          icon={ChevronRight}
          label="Next month"
          className="v-cal-step"
          onClick={() => step(1)}
        />
      </div>
      <div
        ref={grid}
        role="grid"
        aria-label={`${monthName.format(shown)} ${shown.getFullYear()}`}
        className="v-cal-grid"
        onKeyDown={keys}
      >
        <div role="row" className="v-cal-row">
          {days.slice(0, 7).map((d) => (
            <span
              key={d.getDay()}
              role="columnheader"
              className="v-cal-weekday"
              aria-label={new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(d)}
            >
              {weekday.format(d).slice(0, 2)}
            </span>
          ))}
        </div>
        <div key={`${shown.getFullYear()}-${shown.getMonth()}`} className="v-cal-weeks">
          {weeks.map((week) => (
            <div key={week[0]?.toISOString()} role="row" className="v-cal-row">
              {week.map((d) => {
                const isFocus = sameDay(d, focus);
                return (
                  <span key={d.toISOString()} role="gridcell" aria-selected={sameDay(d, chosen)}>
                    <Button
                      variant="plain"
                      morph={false}
                      tooltip={false}
                      className="v-cal-day"
                      data-focus={isFocus || undefined}
                      data-outside={d.getMonth() !== shown.getMonth() || undefined}
                      data-today={sameDay(d, today) || undefined}
                      data-chosen={sameDay(d, chosen) || undefined}
                      disabled={out(d)}
                      tabIndex={isFocus ? 0 : -1}
                      aria-label={fullDay.format(d)}
                      aria-current={sameDay(d, today) ? 'date' : undefined}
                      onClick={() => pick(d)}
                    >
                      {d.getDate()}
                    </Button>
                  </span>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
Calendar.displayName = 'Calendar';

export { Calendar };
