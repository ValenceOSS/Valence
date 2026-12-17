import { Menu } from '@base-ui/react/menu';
import type { ComponentProps } from 'react';
import { useDropdown } from '@ValenceLabs/core/components/Dropdown/DropdownContext';
import { assignRef } from '@ValenceLabs/core/functions/assignRef';

type DropdownTriggerProps = ComponentProps<typeof Menu.Trigger>;

const DropdownTrigger = ({ ref, ...props }: DropdownTriggerProps) => {
  const { trigger } = useDropdown();
  return (
    <Menu.Trigger
      {...props}
      ref={(el: HTMLButtonElement | null) => {
        assignRef(trigger, el);
        assignRef(ref, el);
      }}
    />
  );
};
DropdownTrigger.displayName = 'DropdownTrigger';

export { DropdownTrigger };
