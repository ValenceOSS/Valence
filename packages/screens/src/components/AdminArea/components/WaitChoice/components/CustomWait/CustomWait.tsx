import { useState } from 'react';
import { TextField } from '@ValenceUI/TextField';
import type { CustomWaitProps } from './CustomWait.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

const WHOLE = /^\d+$/u;

/**
 * A wait of somebody's own, typed as a whole number in the rule's unit into a field that runs on
 * into the rule's menu, and kept once Enter is pressed or the field is left, so long as it is from
 * one to the most the rule allows.
 *
 * @param label - The rule the wait is for, read out.
 * @param value - The wait now, if it is one of somebody's own.
 * @param unit - What the wait is counted in.
 * @param most - The longest wait the rule allows.
 * @param hasFocusOnMount - Whether to take the focus as it appears, as it does once Custom is chosen.
 * @param onCommit - Told the wait typed, once it is kept.
 */
const CustomWait = ({ label, value, unit, most, hasFocusOnMount, onCommit }: CustomWaitProps) => {
  const [typed, setTyped] = useState(value === null ? '' : String(value));
  const trimmed = typed.trim();
  const wait = WHOLE.test(trimmed) ? Number(trimmed) : null;
  const isKeepable = wait !== null && wait >= 1 && wait <= most;
  const counted = wait ?? 0;

  const commit = () => {
    if (isKeepable && wait !== value) {
      onCommit(wait);
    }
  };

  return (
    <TextField
      label={label}
      isLabelHidden
      value={typed}
      onValueChange={setTyped}
      inputMode="numeric"
      hasFocusOnMount={hasFocusOnMount}
      joins="next"
      unit={
        unit === 'minutes'
          ? sayCount('screens.giveUpRulesList.waitChoice.minutes', counted)
          : sayCount('screens.giveUpRulesList.waitChoice.hours', counted)
      }
      {...(trimmed === '' || isKeepable
        ? {}
        : {
            error: say('screens.adminArea.addTriggerDialog.aWholeNumberFrom1To', {
              most: most.toString(),
            }),
          })}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          commit();
        }
      }}
      className="min-w-0 flex-1"
    />
  );
};

CustomWait.displayName = 'CustomWait';

export { CustomWait };
