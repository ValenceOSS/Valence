import { useState } from 'react';
import { ChevronsUpDown as ChevronsUpDownIcon } from '@keyline-icons/react/fill';
import { Button } from '@ValenceUI/Button';
import { cn } from '@ValenceUI/cn';
import { Icon } from '@ValenceUI/Icon';
import { OptionMenu } from '@ValenceUI/OptionMenu';
import { PartsField } from '@ValenceUI/PartsField';
import { FIELD_TEXT } from '@ValenceUI/tokens/FIELD_TEXT';
import { PARTS_FIELD_END } from '@ValenceUI/tokens/PARTS_FIELD_END';
import type { TimeFieldProps } from './TimeField.types';
import { say } from '@ValenceI18n/say';

const WHOLE = /^\d{1,2}$/u;

const MINUTES_IN_A_DAY = 24 * 60;

/**
 * Whether this device tells the time in 12 hours rather than 24.
 *
 * @returns The hour cycle.
 */
const hourCycleHere = (): 'h12' | 'h23' => {
  const cycle = new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hourCycle;

  return cycle === 'h12' || cycle === 'h11' ? 'h12' : 'h23';
};

/**
 * A minute of the day as this device says it, such as 20:00 or 8:00 PM.
 *
 * @param minuteOfDay - Minutes since midnight.
 * @param hourCycle - Whether to tell it in 12 hours or 24.
 * @returns The words.
 */
const timeInWords = (minuteOfDay: number, hourCycle: 'h12' | 'h23'): string =>
  new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit', hourCycle }).format(
    new Date(2000, 0, 1, Math.floor(minuteOfDay / 60), minuteOfDay % 60),
  );

/**
 * What this device calls the half of the day a minute falls in, such as AM or PM.
 *
 * @param isAfternoon - Whether it is the second half.
 * @returns The words.
 */
const halfInWords = (isAfternoon: boolean): string =>
  new Intl.DateTimeFormat(undefined, { hour: 'numeric', hourCycle: 'h12' })
    .formatToParts(new Date(2000, 0, 1, isAfternoon ? 15 : 9))
    .find((part) => part.type === 'dayPeriod')?.value ?? (isAfternoon ? 'PM' : 'AM');

/**
 * The hours and minutes a field shows for a minute of the day.
 *
 * @param minuteOfDay - Minutes since midnight.
 * @param hourCycle - Whether to show it in 12 hours or 24.
 * @returns The hours and the minutes as typed.
 */
const partsOf = (minuteOfDay: number, hourCycle: 'h12' | 'h23') => {
  const hour = Math.floor(minuteOfDay / 60);

  return {
    hours: hourCycle === 'h12' ? String(((hour + 11) % 12) + 1) : String(hour).padStart(2, '0'),
    minutes: String(minuteOfDay % 60).padStart(2, '0'),
  };
};

/**
 * A time of day, typed in place as hours and minutes the way this device tells the time, 20 : 00 or
 * 8 : 00 PM, with AM and PM swapped by pressing them and a menu at the end of every half hour or
 * other step to pick from. What is typed is kept once Enter is pressed or a number is left, so long
 * as it makes a time; where it does not, the field edges red and says so until it is typed again.
 *
 * @param label - What the time is for, shown above the field and read out.
 * @param value - The time now, in minutes since midnight.
 * @param onChange - Told the time chosen, in minutes since midnight.
 * @param error - Why the time cannot stand, said under the field.
 * @param step - How many minutes apart the menu's times are.
 * @param hourCycle - Whether to tell the time in 12 hours or 24, where not as this device does.
 * @param className - Extra classes for the caller's own layout.
 */
const TimeField = ({
  label,
  value,
  onChange,
  error,
  step = 30,
  hourCycle = hourCycleHere(),
  className,
}: TimeFieldProps) => {
  const isTwelve = hourCycle === 'h12';
  const [typed, setTyped] = useState(() => partsOf(value, hourCycle));
  const [seen, setSeen] = useState(value);
  const [hasMissed, setHasMissed] = useState(false);
  const isAfternoon = value >= 12 * 60;

  if (value !== seen) {
    setSeen(value);
    setTyped(partsOf(value, hourCycle));
    setHasMissed(false);
  }

  const hour = WHOLE.test(typed.hours.trim()) ? Number(typed.hours.trim()) : Number.NaN;
  const minute = WHOLE.test(typed.minutes.trim()) ? Number(typed.minutes.trim()) : Number.NaN;
  const isHourRight = isTwelve ? hour >= 1 && hour <= 12 : hour >= 0 && hour <= 23;
  const isMinuteRight = minute >= 0 && minute <= 59;
  const isTime = isHourRight && isMinuteRight;

  const minuteOf = (afternoon: boolean) =>
    ((isTwelve ? (hour % 12) + (afternoon ? 12 : 0) : hour) * 60 + minute) % MINUTES_IN_A_DAY;

  const commit = () => {
    setHasMissed(!isTime);

    if (!isTime) {
      return;
    }

    const next = minuteOf(isAfternoon);

    if (next === value) {
      setTyped(partsOf(value, hourCycle));
    } else {
      onChange(next);
    }
  };

  const times = Array.from({ length: Math.ceil(MINUTES_IN_A_DAY / step) }, (_, at) => at * step);

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <span aria-hidden className={FIELD_TEXT.label}>
        {label}
      </span>

      <PartsField
        label={label}
        parts={[
          {
            label: say('common.fieldHours', { field: label }),
            value: typed.hours,
            onValueChange: (hours) => {
              setTyped({ ...typed, hours });
              setHasMissed(false);
            },
            after: ':',
          },
          {
            label: say('common.fieldMinutes', { field: label }),
            value: typed.minutes,
            onValueChange: (minutes) => {
              setTyped({ ...typed, minutes });
              setHasMissed(false);
            },
            isFilling: !isTwelve,
          },
        ]}
        onCommit={commit}
        isInvalid={hasMissed || error !== undefined}
        trailing={
          <>
            {isTwelve ? (
              <span className="flex min-w-0 flex-1 items-center">
                <Button
                  variant="ghost"
                  size="xs"
                  label={say('common.fieldHalfOfDay', { field: label })}
                  hasTooltip={false}
                  disabled={!isTime}
                  className="text-[0.8125rem] text-text"
                  onClick={() => {
                    onChange(minuteOf(!isAfternoon));
                  }}
                >
                  {halfInWords(isAfternoon)}
                </Button>
              </span>
            ) : null}

            <OptionMenu
              label={label}
              groups={[
                {
                  name: label,
                  selectedId: String(value),
                  onSelect: (id) => {
                    onChange(Number(id));
                  },
                  options: times.map((time) => ({
                    id: String(time),
                    label: timeInWords(time, hourCycle),
                  })),
                },
              ]}
              trigger={<Icon of={ChevronsUpDownIcon} size={15} tone="muted" />}
              align="end"
              matchTriggerWidth={false}
              className={PARTS_FIELD_END}
            />
          </>
        }
      />

      {hasMissed ? (
        <span role="alert" className={FIELD_TEXT.error}>
          {say('common.thatIsNotATime')}
        </span>
      ) : null}

      {!hasMissed && error !== undefined ? (
        <span role="alert" className={FIELD_TEXT.error}>
          {error}
        </span>
      ) : null}
    </div>
  );
};

TimeField.displayName = 'TimeField';

export { TimeField };
