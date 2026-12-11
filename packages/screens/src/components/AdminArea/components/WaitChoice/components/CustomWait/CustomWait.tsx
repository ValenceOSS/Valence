import { useState } from 'react';
import { ChevronDown as ChevronDownIcon } from '@keyline-icons/react/fill';
import { Icon } from '@ValenceUI/Icon';
import { OptionMenu } from '@ValenceUI/OptionMenu';
import { TextField } from '@ValenceUI/TextField';
import { countOfWait } from '@ValenceScreens/admin/countOfWait';
import { MINUTES_IN } from '@ValenceScreens/admin/MINUTES_IN';
import { unitOfWait } from '@ValenceScreens/admin/unitOfWait';
import type { WaitUnit } from '@ValenceScreens/admin/WaitUnit';
import type { CustomWaitProps } from './CustomWait.types';
import { say } from '@ValenceI18n/say';

const WHOLE = /^\d+$/u;

const UNITS = ['minutes', 'hours', 'days'] as const;

/**
 * Whether a choice from the unit menu names a unit.
 *
 * @param id - The choice.
 * @returns Whether it does.
 */
const isUnit = (id: string): id is WaitUnit => UNITS.some((unit) => unit === id);

/**
 * What a unit is called in the unit menu, in the language spoken now.
 *
 * @param unit - The unit.
 * @returns Its name.
 */
const nameOfUnit = (unit: WaitUnit): string =>
  unit === 'minutes'
    ? say('screens.adminArea.addTriggerDialog.minutes')
    : unit === 'hours'
      ? say('screens.adminArea.addTriggerDialog.hours')
      : say('screens.smartRules.days');

/**
 * A wait of somebody's own: a whole number in minutes, hours or days, the unit picked from a menu
 * joined on to the field, kept in minutes once Enter is pressed, the field is left or the unit is
 * changed, so long as it comes to between a minute and the most the rule allows. It starts in the
 * largest unit the wait now is a whole number of, or in hours where there is none, and starts again
 * from the wait now whenever that changes to one other than what is typed.
 *
 * @param label - The rule the wait is for, read out.
 * @param value - The wait now, in minutes, if there is one.
 * @param most - The longest wait the rule allows, in minutes.
 * @param hasFocusOnMount - Whether to take the focus as it appears, as it does once Custom is chosen.
 * @param onCommit - Told the wait typed, in minutes, once it is kept.
 */
const CustomWait = ({ label, value, most, hasFocusOnMount, onCommit }: CustomWaitProps) => {
  const startsIn: WaitUnit = value === null ? 'hours' : unitOfWait(value);
  const [unit, setUnit] = useState(startsIn);
  const [typed, setTyped] = useState(value === null ? '' : String(value / MINUTES_IN[startsIn]));
  const [seen, setSeen] = useState(value);
  const trimmed = typed.trim();
  const count = WHOLE.test(trimmed) ? Number(trimmed) : null;
  const minutesIn = (inUnit: WaitUnit) => (count === null ? null : count * MINUTES_IN[inUnit]);
  const isKeepable = (minutes: number | null): minutes is number =>
    minutes !== null && minutes >= 1 && minutes <= most;

  if (value !== seen) {
    setSeen(value);

    if (value !== null && value !== minutesIn(unit)) {
      const next = unitOfWait(value);

      setUnit(next);
      setTyped(String(value / MINUTES_IN[next]));
    }
  }

  const commit = (minutes: number | null) => {
    if (isKeepable(minutes) && minutes !== value) {
      onCommit(minutes);
    }
  };

  return (
    <>
      <TextField
        label={label}
        isLabelHidden
        value={typed}
        onValueChange={setTyped}
        inputMode="numeric"
        hasFocusOnMount={hasFocusOnMount}
        joins="next"
        {...(trimmed === '' || isKeepable(minutesIn(unit))
          ? {}
          : {
              error: say('screens.adminArea.addTriggerDialog.aWholeNumberFrom1To', {
                most: Math.floor(most / MINUTES_IN[unit]).toString(),
              }),
            })}
        onBlur={() => {
          commit(minutesIn(unit));
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
            event.preventDefault();
            commit(minutesIn(unit));
          }
        }}
        className="min-w-0 flex-1"
      />
      <OptionMenu
        label={say('screens.adminArea.addTriggerDialog.unit')}
        groups={[
          {
            name: say('screens.adminArea.addTriggerDialog.unit'),
            selectedId: unit,
            onSelect: (id) => {
              if (isUnit(id)) {
                setUnit(id);
                commit(minutesIn(id));
              }
            },
            options: UNITS.map((each) => ({ id: each, label: nameOfUnit(each) })),
          },
        ]}
        trigger={
          <>
            <span className="whitespace-nowrap">{countOfWait(unit, count ?? 0)}</span>
            <Icon of={ChevronDownIcon} size={13} tone="muted" className="shrink-0" />
          </>
        }
        triggerShape="fieldJoined"
        align="end"
        matchTriggerWidth={false}
        className="shrink-0 rounded-e-none px-2.5"
      />
    </>
  );
};

CustomWait.displayName = 'CustomWait';

export { CustomWait };
