import { useState } from 'react';
import { ChevronsUpDown as ChevronsUpDownIcon } from '@keyline-icons/react/fill';
import { Icon } from '@ValenceUI/Icon';
import { OptionMenu } from '@ValenceUI/OptionMenu';
import { PartsField } from '@ValenceUI/PartsField';
import { FIELD_TEXT } from '@ValenceUI/tokens/FIELD_TEXT';
import { PARTS_FIELD_END } from '@ValenceUI/tokens/PARTS_FIELD_END';
import { hoursInWords } from '@ValenceCore/functions/hoursInWords';
import type { AllowanceChoiceProps } from './AllowanceChoice.types';
import { say } from '@ValenceI18n/say';

const USUAL: readonly number[] = [30, 60, 90, 120, 180, 240];

const NO_LIMIT = 'none';

const CUSTOM = 'custom';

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

  return trimmed === '' ? null : WHOLE.test(trimmed) ? Number(trimmed) : Number.NaN;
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

  const groups = [
    {
      name: label,
      selectedId: isCustom ? CUSTOM : value === null ? NO_LIMIT : String(value),
      onSelect: (id: string) => {
        setIsTyping(id === CUSTOM);

        if (id !== CUSTOM) {
          onChange(id === NO_LIMIT ? null : Number(id));
        } else if (value === null) {
          setHours(String(Math.floor(STARTS_FROM / 60)));
          setMinutes(String(STARTS_FROM % 60));
          setIsEdited(false);
          onChange(STARTS_FROM);
        }
      },
      options: [
        { id: NO_LIMIT, label: say('common.noLimit') },
        ...USUAL.map((each) => ({ id: String(each), label: hoursInWords(each / 60) })),
        { id: CUSTOM, label: say('screens.adminArea.addLibraryDialog.custom') },
      ],
    },
  ];

  if (isCustom) {
    return (
      <div className="flex flex-col gap-1.5">
        <PartsField
          label={label}
          parts={[
            {
              label: say('common.fieldHours', { field: label }),
              value: hours,
              onValueChange: (next) => {
                setIsEdited(true);
                setHours(next);
              },
              after: say('core.partsOfTimeLeft.hours'),
            },
            {
              label: say('common.fieldMinutes', { field: label }),
              value: minutes,
              onValueChange: (next) => {
                setIsEdited(true);
                setMinutes(next);
              },
              after: say('core.partsOfTimeLeft.minutes'),
              isFilling: true,
            },
          ]}
          onCommit={commit}
          isInvalid={isEdited && !isKeepable}
          hasFocusOnMount={isTyping}
          trailing={
            <OptionMenu
              label={label}
              groups={groups}
              trigger={<Icon of={ChevronsUpDownIcon} size={15} tone="muted" />}
              align="end"
              matchTriggerWidth={false}
              className={PARTS_FIELD_END}
            />
          }
        />

        {isEdited && !isKeepable ? (
          <p role="alert" className={FIELD_TEXT.error}>
            {say('screens.householdProfiles.anAllowanceFrom5MinTo24H')}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <OptionMenu
      label={label}
      groups={groups}
      trigger={
        <>
          <span className="truncate">
            {value === null ? say('common.noLimit') : hoursInWords(value / 60)}
          </span>
          <Icon of={ChevronsUpDownIcon} size={15} tone="muted" className="shrink-0" />
        </>
      }
      triggerShape="field"
      align="end"
      matchTriggerWidth
    />
  );
};

AllowanceChoice.displayName = 'AllowanceChoice';

export { AllowanceChoice };
