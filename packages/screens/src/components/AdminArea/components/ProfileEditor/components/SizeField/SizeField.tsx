import { useState } from 'react';
import { ChevronDown as ChevronDownIcon } from '@keyline-icons/react';
import { Icon } from '@ValenceUI/Icon';
import { OptionMenu } from '@ValenceUI/OptionMenu';
import { TextField } from '@ValenceUI/TextField';
import { menuGroupsOf } from '@ValenceUI/menuGroupsOf';
import type { SizeFieldProps } from './SizeField.types';
import { say } from '@ValenceI18n/say';

type Unit = 'gb' | 'mb';

const PER: Readonly<Record<Unit, number>> = { gb: 1024, mb: 1 };

const UNITS = [
  { id: 'gb', label: say('screens.profileEditor.qualitySizes.gigabytesAnHour') },
  { id: 'mb', label: say('screens.profileEditor.qualitySizes.megabytesAnHour') },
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
    ? ''
    : Number((megabytes / PER[unit]).toFixed(unit === 'gb' ? 2 : 0)).toString();

/**
 * A size an hour for one end of a quality's limits, typed in gigabytes or megabytes as chosen at
 * its end — joined on as a split button's halves are, since the number and its unit are one answer
 * — starting in gigabytes. What is typed is kept as it is while it is being
 * typed, so a half-written number is not rewritten under the cursor, and is taken once the field is
 * left: nothing for no limit. Changing the unit changes how the size is shown, never the size. A size
 * that comes in from elsewhere, such as the recommended sizes being put back, replaces what is shown.
 *
 * @param label - What the size is, read out in place of a label beside it.
 * @param megabytes - The size in megabytes, or null for no limit.
 * @param onChange - Told the size in megabytes, or null, once it is set.
 */
const SizeField = ({ label, megabytes, onChange }: SizeFieldProps) => {
  const [unit, setUnit] = useState<Unit>('gb');
  const [text, setText] = useState(writtenIn(megabytes, unit));
  const [shownFor, setShownFor] = useState(megabytes);

  if (shownFor !== megabytes) {
    setShownFor(megabytes);
    setText(writtenIn(megabytes, unit));
  }

  const take = () => {
    const typed = text.trim();
    const amount = Number(typed);

    if (typed === '' || !Number.isFinite(amount) || amount <= 0) {
      setText('');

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
    <div className="flex min-w-0 items-end">
      <TextField
        label={label}
        isLabelHidden
        size="sm"
        type="number"
        min={0}
        value={text}
        placeholder={say('common.noLimit')}
        onValueChange={setText}
        onBlur={take}
        joins="next"
        className="min-w-0 flex-1"
      />
      <OptionMenu
        label={say('screens.profileEditor.qualitySizes.unitForLabel', { label })}
        triggerShape="fieldJoined"
        size="sm"
        align="end"
        groups={menuGroupsOf(
          say('screens.profileEditor.qualitySizes.unitForLabel', { label }),
          UNITS,
          unit,
          (next) => {
            const chosen: Unit = next === 'mb' ? 'mb' : 'gb';

            setUnit(chosen);
            setText(writtenIn(megabytes, chosen));
          },
        )}
        trigger={
          <>
            <span className="whitespace-nowrap">
              {UNITS.find((one) => one.id === unit)?.label ?? ''}
            </span>
            <Icon of={ChevronDownIcon} size={13} tone="muted" className="shrink-0" />
          </>
        }
        className="h-7 shrink-0 px-2 text-[0.8125rem]"
      />
    </div>
  );
};

SizeField.displayName = 'SizeField';

export { SizeField };
