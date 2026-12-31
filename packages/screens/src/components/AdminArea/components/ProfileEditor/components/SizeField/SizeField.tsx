import { useState } from "react";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { InputGroup } from "@ValenceLabs/core/components/InputGroup/InputGroup";
import { Select } from "@ValenceLabs/core/components/Select/Select";
import { SelectItem } from "@ValenceLabs/core/components/SelectItem/SelectItem";
import type { SizeFieldProps } from "@ValenceScreens/components/AdminArea/components/ProfileEditor/components/SizeField/SizeField.types";
import { t } from "@ValenceI18n/t";

type Unit = "gb" | "mb";

const PER: Readonly<Record<Unit, number>> = { gb: 1024, mb: 1 };

const UNITS: readonly { id: Unit; label: string }[] = [
  { id: "gb", label: t("screens.profileEditor.qualitySizes.gigabytesAnHour") },
  { id: "mb", label: t("screens.profileEditor.qualitySizes.megabytesAnHour") },
];

/**
 * Writes a size in the unit it is typed in, the way it is typed: gigabytes to two places at most,
 * megabytes whole, with no places it does not need.
 *
 * @param megabytes - The size, or none.
 * @param unit - What it is typed in.
 * @returns It in that unit, or nothing for none.
 */
const writtenIn = (megabytes: number | null, unit: Unit): string =>
  megabytes === null
    ? ""
    : Number((megabytes / PER[unit]).toFixed(unit === "gb" ? 2 : 0)).toString();

/**
 * A size an hour for one end of a quality's limits, typed in gigabytes or megabytes as chosen at
 * its end, the number and its unit joined as one answer, starting in gigabytes. What is typed is kept as it is while it is being
 * typed, so a half-written number is not rewritten under the cursor, and is taken once the field is
 * left: nothing for no limit. Changing the unit changes how the size is shown, never the size. A size
 * that comes in from elsewhere, such as the recommended sizes being put back, replaces what is shown.
 *
 * @param label - What the size is, read out in place of a label beside it.
 * @param megabytes - The size in megabytes, or null for no limit.
 * @param onChange - Told the size in megabytes, or null, once it is set.
 */
const SizeField = ({ label, megabytes, onChange }: SizeFieldProps) => {
  const [unit, setUnit] = useState<Unit>("gb");
  const [text, setText] = useState(writtenIn(megabytes, unit));
  const [shownFor, setShownFor] = useState(megabytes);

  if (shownFor !== megabytes) {
    setShownFor(megabytes);
    setText(writtenIn(megabytes, unit));
  }

  const take = () => {
    const typed = text.trim();
    const amount = Number(typed);

    if (typed === "" || !Number.isFinite(amount) || amount <= 0) {
      setText("");

      if (megabytes !== null) {
        onChange(null);
      }

      return;
    }

    if (writtenIn(megabytes, unit) !== typed) {
      onChange(Math.round(amount * PER[unit]));
    }
  };

  return (
    <InputGroup size="sm" className="min-w-0">
      <Input
        size="sm"
        aria-label={label}
        type="number"
        min={0}
        value={text}
        placeholder={t("common.noLimit")}
        onValueChange={setText}
        onBlur={take}
      />
      <Select
        size="sm"
        aria-label={t("screens.profileEditor.qualitySizes.unitForLabel", { label })}
        value={unit}
        onValueChange={(next) => {
          const chosen = UNITS.find((one) => one.id === next)?.id;

          if (chosen !== undefined) {
            setUnit(chosen);
            setText(writtenIn(megabytes, chosen));
          }
        }}
      >
        {UNITS.map((one) => (
          <SelectItem key={one.id} value={one.id}>
            {one.label}
          </SelectItem>
        ))}
      </Select>
    </InputGroup>
  );
};

SizeField.displayName = "SizeField";

export { SizeField };
