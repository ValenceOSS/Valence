import { ChevronsUpDown as ChevronsUpDownIcon } from '@keyline-icons/react/fill';
import { Icon } from '@ValenceUI/Icon';
import { OptionMenu } from '@ValenceUI/OptionMenu';
import type { SettingChoiceProps } from './SettingChoice.types';

/**
 * A choice set at the end of a setting's row, as wide as a short answer rather than the whole
 * dialog, showing what is chosen and opening the rest beneath it.
 *
 * @param label - What is being chosen, read out and heading the list.
 * @param options - What can be chosen.
 * @param selectedId - What is chosen now.
 * @param onSelect - Told what was chosen.
 * @param isFull - Whether it fills the width it is given, for a choice under its own label rather
 *   than at the end of a row.
 */
const SettingChoice = ({
  label,
  options,
  selectedId,
  onSelect,
  isFull = false,
}: SettingChoiceProps) => (
  <div className={isFull ? 'w-full' : 'w-56 max-w-full'}>
    <OptionMenu
      label={label}
      groups={[{ name: label, selectedId, onSelect, options: [...options] }]}
      trigger={
        <>
          <span className="truncate">
            {options.find((option) => option.id === selectedId)?.label ?? selectedId}
          </span>
          <Icon of={ChevronsUpDownIcon} size={15} tone="muted" className="shrink-0" />
        </>
      }
      triggerShape="field"
      align="end"
      matchTriggerWidth
    />
  </div>
);

SettingChoice.displayName = 'SettingChoice';

export { SettingChoice };
