import { Select } from "@ValenceLabs/core/components/Select/Select";
import { SelectItem } from "@ValenceLabs/core/components/SelectItem/SelectItem";
import { durationWheels } from "@ValenceClient/screenTime/durationWheels";
import type { DurationMenusProps } from "@ValenceScreens/components/ScreenTimeIsUp/components/DurationMenus/DurationMenus.types";
import { t } from "@ValenceI18n/t";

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
    <Select
      aria-label={label}
      value={String(chosen)}
      onValueChange={(id) => {
        if (id !== null) {
          onChange(kept(choose(Number.parseInt(id, 10))));
        }
      }}
      className="min-w-0 flex-1"
    >
      {choices.map((each) => (
        <SelectItem key={each} value={String(each)}>
          {sayOne(each)}
        </SelectItem>
      ))}
    </Select>
  );

  return (
    <div className="flex gap-3">
      {menu(
        t("screens.adminArea.addTriggerDialog.hours"),
        hours,
        hourChoices,
        (each) => t("common.count.hoursShort", { count: each }),
        (each) => each * 60 + over,
      )}
      {menu(
        t("screens.adminArea.addTriggerDialog.minutes"),
        over,
        minuteChoices,
        (each) => t("common.count.minutesShort", { count: each }),
        (each) => hours * 60 + each,
      )}
    </div>
  );
};

DurationMenus.displayName = "DurationMenus";

export { DurationMenus };
