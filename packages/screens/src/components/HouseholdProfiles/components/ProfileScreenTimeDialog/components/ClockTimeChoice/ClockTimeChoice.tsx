import { clockTimeOf } from "@ValenceClient/screenTime/clockTimeOf";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Select } from "@ValenceLabs/core/components/Select/Select";
import { SelectItem } from "@ValenceLabs/core/components/SelectItem/SelectItem";
import type { ClockTimeChoiceProps } from "@ValenceScreens/components/HouseholdProfiles/components/ProfileScreenTimeDialog/components/ClockTimeChoice/ClockTimeChoice.types";

const STEP = 30;

const MINUTES_IN_A_DAY = 24 * 60;

const HALF_HOURS = Array.from({ length: MINUTES_IN_A_DAY / STEP }, (_, at) => at * STEP);

/**
 * A time of day chosen from every half hour, said the way this device tells the time; a time
 * already kept off the half hour, set from another client, stays in the list in its place.
 *
 * @param label - What the time is for.
 * @param value - The minute of the day chosen now.
 * @param onChange - Called with the minute of the day chosen.
 * @param error - What is wrong with the time, shown under it.
 */
const ClockTimeChoice = ({ label, value, onChange, error }: ClockTimeChoiceProps) => {
  const times = HALF_HOURS.includes(value)
    ? HALF_HOURS
    : [...HALF_HOURS, value].toSorted((one, other) => one - other);

  return (
    <Field label={label} {...(error === undefined ? {} : { error })}>
      <Select
        value={String(value)}
        onValueChange={(id) => {
          if (id !== null) {
            onChange(Number(id));
          }
        }}
        className="w-full"
      >
        {times.map((minute) => (
          <SelectItem key={minute} value={String(minute)}>
            {clockTimeOf(minute)}
          </SelectItem>
        ))}
      </Select>
    </Field>
  );
};

ClockTimeChoice.displayName = "ClockTimeChoice";

export { ClockTimeChoice };
