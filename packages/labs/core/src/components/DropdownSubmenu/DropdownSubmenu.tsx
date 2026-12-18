import { Menu } from '@base-ui/react/menu';
import { ChevronRight } from '@keyline-icons/react';
import { useRef, useState, type ReactNode } from 'react';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';
import { DropdownContext } from '@ValenceLabs/core/components/Dropdown/DropdownContext';
import { DropdownPopup } from '@ValenceLabs/core/components/DropdownPopup/DropdownPopup';
import { cn } from '@ValenceLabs/core/functions/cn';
import { dropdownEndStyles } from '@ValenceLabs/core/components/Dropdown/dropdownEndStyles';
import { dropdownItemStyles } from '@ValenceLabs/core/components/Dropdown/dropdownItemStyles';
import { dropdownLabelStyles } from '@ValenceLabs/core/components/Dropdown/dropdownLabelStyles';

type DropdownSubmenuProps = { label: ReactNode; icon?: Glyph | undefined; children: ReactNode };

const DropdownSubmenu = ({ label, icon: Icon, children }: DropdownSubmenuProps) => {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLElement | null>(null);
  return (
    <DropdownContext.Provider value={{ open, trigger, nested: true }}>
      <Menu.SubmenuRoot open={open} onOpenChange={setOpen}>
        <Menu.SubmenuTrigger
          className={dropdownItemStyles()}
          ref={(el: HTMLElement | null) => {
            trigger.current = el;
          }}
        >
          {Icon ? <Icon aria-hidden="true" /> : null}
          <span className={dropdownLabelStyles()}>{label}</span>
          <span
            className={cn(dropdownEndStyles(), 'dd-chev text-muted rtl:[transform:scaleX(-1)]')}
          >
            <ChevronRight aria-hidden="true" />
          </span>
        </Menu.SubmenuTrigger>
        <DropdownPopup>{children}</DropdownPopup>
      </Menu.SubmenuRoot>
    </DropdownContext.Provider>
  );
};
DropdownSubmenu.displayName = 'DropdownSubmenu';

export { DropdownSubmenu };
