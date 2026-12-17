import { Menu } from '@base-ui/react/menu';
import type { ComponentProps } from 'react';
import { useDropdown } from './DropdownContext';

type DropdownTriggerProps = ComponentProps<typeof Menu.Trigger>;

const DropdownTrigger = ({ ref, ...props }: DropdownTriggerProps) => {
  const { trigger } = useDropdown();
  return (
    <Menu.Trigger
      {...props}
      ref={(el: HTMLButtonElement | null) => {
        trigger.current = el;
        if (typeof ref === 'function') ref(el);
        else if (ref) ref.current = el;
      }}
    />
  );
};
DropdownTrigger.displayName = 'DropdownTrigger';

export { DropdownTrigger };
