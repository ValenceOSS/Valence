import { useState } from 'react';
import { SegmentedRow } from '@ValenceUI/SegmentedRow';
import { TextField } from '@ValenceUI/TextField';
import { MENU } from '@ValenceUI/tokens/menu';
import type { CustomWaitProps } from './CustomWait.types';
import { say } from '@ValenceI18n/say';

const WHOLE = /^\d+$/u;

const UNITS = {
  minutes: {
    small: say('screens.adminArea.addTriggerDialog.minutes'),
    large: say('screens.adminArea.addTriggerDialog.hours'),
    per: 60,
  },
  hours: {
    small: say('screens.adminArea.addTriggerDialog.hours'),
    large: say('screens.smartRules.days'),
    per: 24,
  },
} as const;

/**
 * A wait of somebody's own, at the foot of a rule's menu: a whole number, in the rule's own unit or
 * the next one up, kept once Enter is pressed or the field is left, so long as it comes to between
 * one and the most the rule allows. A dot marks it where it is the wait in force. Keys pressed in
 * it stay in it, rather than moving about the menu, apart from Escape, which closes the menu.
 *
 * @param label - The rule the wait is for, read out.
 * @param value - The wait now, in the rule's own unit, where it is one.
 * @param isChosen - Whether a wait of somebody's own is the one in force.
 * @param unit - The rule's own unit.
 * @param most - The longest wait the rule allows, in its own unit.
 * @param onCommit - Told the wait typed, in the rule's own unit, once it is kept.
 */
const CustomWait = ({ label, value, isChosen, unit, most, onCommit }: CustomWaitProps) => {
  const units = UNITS[unit];
  const startsLarge = value !== null && value % units.per === 0;
  const [isLarge, setIsLarge] = useState(startsLarge);
  const [typed, setTyped] = useState(
    value === null ? '' : String(startsLarge ? value / units.per : value),
  );
  const trimmed = typed.trim();
  const wait = WHOLE.test(trimmed) ? Number(trimmed) * (isLarge ? units.per : 1) : null;
  const isKeepable = wait !== null && wait >= 1 && wait <= most;

  const commit = (next: number | null) => {
    if (next !== null && next >= 1 && next <= most && next !== value) {
      onCommit(next);
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-3 px-0.5">
        <span className={MENU.marker}>{isChosen ? <span className={MENU.dot} /> : null}</span>
        <span className="flex-1 text-sm">{say('screens.adminArea.addLibraryDialog.custom')}</span>
      </div>

      <div className="flex items-start gap-2 ps-[1.375rem]">
        <TextField
          label={label}
          isLabelHidden
          value={typed}
          onValueChange={setTyped}
          inputMode="numeric"
          size="sm"
          {...(trimmed === '' || isKeepable
            ? {}
            : {
                error: say('screens.adminArea.addTriggerDialog.aWholeNumberFrom1To', {
                  most: (isLarge ? Math.floor(most / units.per) : most).toString(),
                }),
              })}
          onBlur={() => {
            commit(wait);
          }}
          onKeyDown={(event) => {
            if (event.key !== 'Escape') {
              event.stopPropagation();
            }

            if (event.key === 'Enter') {
              event.preventDefault();
              commit(wait);
            }
          }}
          className="w-20"
        />

        <SegmentedRow
          label={say('screens.adminArea.addTriggerDialog.unit')}
          size="sm"
          items={[
            { id: 'small', label: units.small },
            { id: 'large', label: units.large },
          ]}
          value={isLarge ? 'large' : 'small'}
          onSelect={(id) => {
            const toLarge = id === 'large';

            setIsLarge(toLarge);

            if (WHOLE.test(trimmed)) {
              commit(Number(trimmed) * (toLarge ? units.per : 1));
            }
          }}
        />
      </div>
    </div>
  );
};

CustomWait.displayName = 'CustomWait';

export { CustomWait };
