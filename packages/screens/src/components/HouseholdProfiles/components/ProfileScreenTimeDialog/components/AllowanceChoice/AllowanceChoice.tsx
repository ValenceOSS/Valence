import { useState } from "react";
import type { KeyboardEvent } from "react";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { Select } from "@ValenceLabs/core/components/Select/Select";
import { SelectItem } from "@ValenceLabs/core/components/SelectItem/SelectItem";
import { hoursInWords } from "@ValenceCore/functions/hoursInWords";
import type { AllowanceChoiceProps } from "@ValenceScreens/components/HouseholdProfiles/components/ProfileScreenTimeDialog/components/AllowanceChoice/AllowanceChoice.types";
import { t } from "@ValenceI18n/t";

const USUAL: readonly number[] = [30, 60, 90, 120, 180, 240];

const NO_LIMIT = "none";

const CUSTOM = "custom";

const WHOLE = /^\d+$/u;

const LEAST = 5;

const MOST = 24 * 60;

const STARTS_FROM = 60;

/**
 * What a field of whole numbers holds, as a number: nothing where it is empty, and NaN where it
 * holds anything other than a whole number.
 *
 * @param text - What is typed.
 * @returns The number.
 */
const countOf = (text: string): number | null => {
  const trimmed = text.trim();

  return trimmed === "" ? null : WHOLE.test(trimmed) ? Number(trimmed) : Number.NaN;
};

/**
 * One day's allowance of screen time: no limit, one of the usual lengths, or Custom, which turns the
 * choice into one field reading hours and minutes, such as 1 h 30 min, with the menu still inside it
 * to go back to one of the others. An allowance none of the usual lengths names shows in that field,
 * and Custom chosen with no limit starts from an hour, kept at once so what is shown is what holds.
 * What is typed is kept once Enter is pressed or
 * the hours or minutes are left, so long as it comes to between 5 minutes and 24 hours.
 *
 * @param label - Which days it is for, read out and heading the menu.
 * @param value - The allowance now, in minutes, or nothing for no limit.
 * @param onChange - Told the allowance chosen, in minutes, or nothing for no limit.
 */
const AllowanceChoice = ({ label, value, onChange }: AllowanceChoiceProps) => {
  const isOwn = value !== null && !USUAL.includes(value);
  const [isTyping, setIsTyping] = useState(false);
  const [hours, setHours] = useState(String(Math.floor((value ?? STARTS_FROM) / 60)));
  const [minutes, setMinutes] = useState(String((value ?? STARTS_FROM) % 60));
  const [isEdited, setIsEdited] = useState(false);

  const [seen, setSeen] = useState(value);
  const isCustom = isTyping || isOwn;
  const hourCount = countOf(hours);
  const minuteCount = countOf(minutes);
  const typed =
    hourCount === null && minuteCount === null ? null : (hourCount ?? 0) * 60 + (minuteCount ?? 0);
  const isKeepable =
    typed !== null &&
    Number.isInteger(typed) &&
    (minuteCount ?? 0) < 60 &&
    typed >= LEAST &&
    typed <= MOST;

  if (value !== seen) {
    setSeen(value);

    if (value !== null && value !== typed) {
      setHours(String(Math.floor(value / 60)));
      setMinutes(String(value % 60));
      setIsEdited(false);
    }
  }

  const commit = () => {
    if (isEdited && isKeepable && typed !== value) {
      onChange(typed);
    }
  };

  const choose = (id: string) => {
    setIsTyping(id === CUSTOM);

    if (id !== CUSTOM) {
      onChange(id === NO_LIMIT ? null : Number(id));
    } else if (value === null) {
      setHours(String(Math.floor(STARTS_FROM / 60)));
      setMinutes(String(STARTS_FROM % 60));
      setIsEdited(false);
      onChange(STARTS_FROM);
    }
  };

  /**
   * Keeps what was typed once Enter is pressed in either box.
   *
   * @param event - The key pressed.
   */
  const keepOnEnter = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      commit();
    }
  };

  const isWrong = isCustom && isEdited && !isKeepable;

  return (
    <div className="flex flex-col gap-2">
      <Field label={label}>
        <Select
          value={isCustom ? CUSTOM : value === null ? NO_LIMIT : String(value)}
          onValueChange={(id) => {
            if (id !== null) {
              choose(id);
            }
          }}
          className="w-full"
        >
          <SelectItem value={NO_LIMIT}>{t("common.noLimit")}</SelectItem>
          {USUAL.map((each) => (
            <SelectItem key={each} value={String(each)}>
              {hoursInWords(each / 60)}
            </SelectItem>
          ))}
          <SelectItem value={CUSTOM}>{t("screens.adminArea.addLibraryDialog.custom")}</SelectItem>
        </Select>
      </Field>

      {isCustom ? (
        <div className="grid grid-cols-2 gap-2">
          <Input
            aria-label={t("common.fieldHours", { field: label })}
            aria-invalid={isWrong || undefined}
            inputMode="numeric"
            allow={/^\d*$/u}
            unit={t("core.partsOfTimeLeft.hours")}
            autoFocus={isTyping}
            value={hours}
            onValueChange={(next) => {
              setIsEdited(true);
              setHours(next);
            }}
            onBlur={commit}
            onKeyDown={keepOnEnter}
          />
          <Input
            aria-label={t("common.fieldMinutes", { field: label })}
            aria-invalid={isWrong || undefined}
            inputMode="numeric"
            allow={/^\d*$/u}
            unit={t("core.partsOfTimeLeft.minutes")}
            value={minutes}
            onValueChange={(next) => {
              setIsEdited(true);
              setMinutes(next);
            }}
            onBlur={commit}
            onKeyDown={keepOnEnter}
          />
        </div>
      ) : null}

      {isWrong ? (
        <p role="alert" className="text-[0.8125rem] font-medium text-error">
          {t("screens.householdProfiles.anAllowanceFrom5MinTo24H")}
        </p>
      ) : null}
    </div>
  );
};

AllowanceChoice.displayName = "AllowanceChoice";

export { AllowanceChoice };
