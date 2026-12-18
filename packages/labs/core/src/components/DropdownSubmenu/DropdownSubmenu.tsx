import { Menu } from '@base-ui/react/menu';
import { ChevronRight } from '@keyline-icons/react';
import { useRef, useState, type ReactNode } from 'react';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';
import { DropdownContext } from '@ValenceLabs/core/components/Dropdown/DropdownContext';
import { DropdownPopup } from '@ValenceLabs/core/components/DropdownPopup/DropdownPopup';

type DropdownSubmenuProps = { label: ReactNode; icon?: Glyph | undefined; children: ReactNode };

const DropdownSubmenu = ({ label, icon: Icon, children }: DropdownSubmenuProps) => {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLElement | null>(null);
  return (
    <DropdownContext.Provider value={{ open, trigger, nested: true }}>
      <Menu.SubmenuRoot open={open} onOpenChange={setOpen}>
        <Menu.SubmenuTrigger
          className="dd-item"
          ref={(el: HTMLElement | null) => {
            trigger.current = el;
          }}
        >
          {Icon ? <Icon aria-hidden="true" /> : null}
          <span className="dd-label">{label}</span>
          <span className="dd-end dd-chev">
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
