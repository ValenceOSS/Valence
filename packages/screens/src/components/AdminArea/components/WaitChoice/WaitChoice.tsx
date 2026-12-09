import { ChevronsUpDown as ChevronsUpDownIcon } from '@keyline-icons/react/fill';
import { Icon } from '@ValenceUI/Icon';
import { OptionMenu } from '@ValenceUI/OptionMenu';
import { nameOfWait } from '@ValenceScreens/admin/nameOfWait';
import { CustomWait } from './components/CustomWait/CustomWait';
import type { WaitChoiceProps } from './WaitChoice.types';
import { say } from '@ValenceI18n/say';

const NEVER = 'never';

const OWN = 'own';

/**
 * How long Valence waits on one kind of trouble before giving up on a download, as one menu: the
 * waits on offer, never, and at its foot a wait of somebody's own, typed in. The control says the
 * wait in words, whichever it is. Where there is a lead choice, such as following the defaults, it
 * comes first and stands for no wait of this one's own.
 *
 * @param label - The rule, read out.
 * @param choices - The waits on offer, without never.
 * @param value - The wait now, null for never, or nothing where the lead choice stands.
 * @param unit - What the wait is counted in.
 * @param most - The longest wait the rule allows.
 * @param lead - A choice to put first, which stands for no wait of this one's own.
 * @param onChange - Told the wait chosen, null for never, or nothing for the lead choice.
 */
const WaitChoice = ({ label, choices, value, unit, most, lead, onChange }: WaitChoiceProps) => {
  const isOwn = typeof value === 'number' && !choices.some((choice) => choice.id === String(value));
  const options = [
    ...(lead === undefined ? [] : [lead]),
    ...choices,
    { id: NEVER, label: say('common.never') },
  ];
  const selectedId = isOwn
    ? OWN
    : value === undefined
      ? (lead?.id ?? NEVER)
      : value === null
        ? NEVER
        : String(value);
  const shown = value === undefined ? (lead?.label ?? '') : nameOfWait(value, unit, choices);

  return (
    <div className="w-56 max-w-full">
      <OptionMenu
        label={label}
        groups={[
          {
            name: say('screens.giveUpRulesList.waitRow.giveUpAfter'),
            selectedId,
            onSelect: (id) => {
              onChange(id === NEVER ? null : id === lead?.id ? undefined : Number(id));
            },
            options,
          },
        ]}
        footer={
          <CustomWait
            label={label}
            value={isOwn ? value : null}
            isChosen={isOwn}
            unit={unit}
            most={most}
            onCommit={onChange}
          />
        }
        trigger={
          <>
            <span className="truncate">{shown}</span>
            <Icon of={ChevronsUpDownIcon} size={15} tone="muted" className="shrink-0" />
          </>
        }
        triggerShape="field"
        align="end"
        matchTriggerWidth={false}
      />
    </div>
  );
};

WaitChoice.displayName = 'WaitChoice';

export { WaitChoice };
