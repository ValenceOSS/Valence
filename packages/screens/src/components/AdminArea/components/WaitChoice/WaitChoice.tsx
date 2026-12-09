import { useState } from 'react';
import { ChevronsUpDown as ChevronsUpDownIcon } from '@keyline-icons/react/fill';
import { Icon } from '@ValenceUI/Icon';
import { OptionMenu } from '@ValenceUI/OptionMenu';
import { CustomWait } from './components/CustomWait/CustomWait';
import type { WaitChoiceProps } from './WaitChoice.types';
import { say } from '@ValenceI18n/say';

const CUSTOM = 'custom';

const NEVER = 'never';

/**
 * How long Valence waits on one kind of trouble before giving up on a download: one of the waits
 * on offer, a wait of somebody's own typed beside it, or never. A wait none of the choices names
 * shows as one of somebody's own. Where there is a lead choice, such as following the defaults, it
 * comes first and stands for no wait of this one's own.
 *
 * @param label - The rule, read out and naming the field for a wait of one's own.
 * @param choices - The waits on offer, without never.
 * @param value - The wait now, null for never, or nothing where the lead choice stands.
 * @param unit - What the wait is counted in.
 * @param most - The longest wait the rule allows.
 * @param lead - A choice to put first, which stands for no wait of this one's own.
 * @param onChange - Told the wait chosen, null for never, or nothing for the lead choice.
 */
const WaitChoice = ({ label, choices, value, unit, most, lead, onChange }: WaitChoiceProps) => {
  const [isTyping, setIsTyping] = useState(false);
  const isNamed =
    value === undefined || value === null || choices.some((choice) => choice.id === String(value));
  const isCustom = isTyping || !isNamed;
  const options = [
    ...(lead === undefined ? [] : [lead]),
    ...choices,
    { id: CUSTOM, label: say('screens.adminArea.addLibraryDialog.custom') },
    { id: NEVER, label: say('common.never') },
  ];
  const selectedId = isCustom
    ? CUSTOM
    : value === undefined
      ? (lead?.id ?? NEVER)
      : value === null
        ? NEVER
        : String(value);

  return (
    <div className="flex max-w-full flex-wrap items-start justify-end gap-2">
      {isCustom ? (
        <CustomWait
          label={label}
          value={typeof value === 'number' ? value : null}
          unit={unit}
          most={most}
          onCommit={(wait) => {
            setIsTyping(false);
            onChange(wait);
          }}
        />
      ) : null}

      <div className="w-56 max-w-full">
        <OptionMenu
          label={label}
          groups={[
            {
              name: say('screens.giveUpRulesList.waitRow.giveUpAfter'),
              selectedId,
              onSelect: (id) => {
                setIsTyping(id === CUSTOM);

                if (id !== CUSTOM) {
                  onChange(id === NEVER ? null : id === lead?.id ? undefined : Number(id));
                }
              },
              options,
            },
          ]}
          trigger={
            <>
              <span className="truncate">
                {options.find((option) => option.id === selectedId)?.label}
              </span>
              <Icon of={ChevronsUpDownIcon} size={15} tone="muted" className="shrink-0" />
            </>
          }
          triggerShape="field"
          align="end"
          matchTriggerWidth
        />
      </div>
    </div>
  );
};

WaitChoice.displayName = 'WaitChoice';

export { WaitChoice };
