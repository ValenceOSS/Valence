import { useState } from "react";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { InputGroup } from "@ValenceLabs/core/components/InputGroup/InputGroup";
import { Select } from "@ValenceLabs/core/components/Select/Select";
import { SelectItem } from "@ValenceLabs/core/components/SelectItem/SelectItem";
import { countOfWait } from "@ValenceScreens/admin/countOfWait";
import { MINUTES_IN } from "@ValenceScreens/admin/MINUTES_IN";
import { unitOfWait } from "@ValenceScreens/admin/unitOfWait";
import type { WaitUnit } from "@ValenceScreens/admin/WaitUnit";
import type { CustomWaitProps } from "@ValenceScreens/components/AdminArea/components/WaitChoice/components/CustomWait/CustomWait.types";
import { t } from "@ValenceI18n/t";

const WHOLE = /^\d+$/u;

const UNITS = ["minutes", "hours", "days"] as const;

/**
 * Whether a choice from the unit menu names a unit.
 *
 * @param id - The choice.
 * @returns Whether it does.
 */
const isUnit = (id: string): id is WaitUnit => UNITS.some((unit) => unit === id);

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
 * @param menu - A menu joined on after the unit, if there is one.
 */
const CustomWait = ({ label, value, most, hasFocusOnMount, onCommit, menu }: CustomWaitProps) => {
  const startsIn: WaitUnit = value === null ? "hours" : unitOfWait(value);
  const [unit, setUnit] = useState(startsIn);
  const [typed, setTyped] = useState(value === null ? "" : String(value / MINUTES_IN[startsIn]));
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

  const problem =
    trimmed === "" || isKeepable(minutesIn(unit))
      ? undefined
      : t("screens.adminArea.addTriggerDialog.aWholeNumberFrom1To", {
          most: Math.floor(most / MINUTES_IN[unit]).toString(),
        });

  return (
    <Field label={label} hideLabel error={problem} className="min-w-0 flex-1">
      <InputGroup>
        <Input
          value={typed}
          onValueChange={setTyped}
          inputMode="numeric"
          autoFocus={hasFocusOnMount}
          onBlur={() => {
            commit(minutesIn(unit));
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.nativeEvent.isComposing) {
              event.preventDefault();
              commit(minutesIn(unit));
            }
          }}
        />
        <Select
          aria-label={t("screens.adminArea.addTriggerDialog.unit")}
          value={unit}
          onValueChange={(id) => {
            if (id !== null && isUnit(id)) {
              setUnit(id);
              commit(minutesIn(id));
            }
          }}
          className="shrink-0"
        >
          {UNITS.map((each) => (
            <SelectItem key={each} value={each}>
              {countOfWait(each, count ?? 0)}
            </SelectItem>
          ))}
        </Select>
        {menu}
      </InputGroup>
    </Field>
  );
};

CustomWait.displayName = "CustomWait";

export { CustomWait };
