import { ChevronsUpDown as ChevronsUpDownIcon } from '@keyline-icons/react';
import { Icon } from '@ValenceUI/Icon';
import { OptionMenu } from '@ValenceUI/OptionMenu';
import { durationWheels } from '@ValenceClient/screenTime/durationWheels';
import type { DurationMenusProps } from './DurationMenus.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

/**
 * A length of time chosen on two menus side by side, hours and minutes in fives, as the phone
 * chooses one on its two wheels, keeping to the same bounds: never less than five minutes nor more
 * than the most hours.
 *
 * @param minutes - The length now, in minutes.
 * @param mostHours - The longest it may be, in hours.
 * @param onChange - Told the length chosen, in minutes.
 */
const DurationMenus = ({ minutes, mostHours, onChange }: DurationMenusProps) => {
  const { hours, over, hourChoices, minuteChoices, kept } = durationWheels(minutes, mostHours);

  const menu = (
    label: string,
    chosen: number,
    choices: readonly number[],
    sayOne: (each: number) => string,
    choose: (each: number) => number,
  ) => (
    <OptionMenu
      label={label}
      groups={[
        {
          name: label,
          selectedId: String(chosen),
          onSelect: (id) => {
            onChange(kept(choose(Number.parseInt(id, 10))));
          },
          options: choices.map((each) => ({ id: String(each), label: sayOne(each) })),
        },
      ]}
      trigger={
        <>
          <span className="truncate">{sayOne(chosen)}</span>
          <Icon of={ChevronsUpDownIcon} size={14} className="shrink-0" />
        </>
      }
      triggerShape="field"
      align="center"
      className="min-w-0 flex-1"
    />
  );

  return (
    <div className="flex gap-3">
      {menu(
        say('screens.adminArea.addTriggerDialog.hours'),
        hours,
        hourChoices,
        (each) => sayCount('common.count.hoursShort', each),
        (each) => each * 60 + over,
      )}
      {menu(
        say('screens.adminArea.addTriggerDialog.minutes'),
        over,
        minuteChoices,
        (each) => sayCount('common.count.minutesShort', each),
        (each) => hours * 60 + each,
      )}
    </div>
  );
};

DurationMenus.displayName = 'DurationMenus';

export { DurationMenus };
