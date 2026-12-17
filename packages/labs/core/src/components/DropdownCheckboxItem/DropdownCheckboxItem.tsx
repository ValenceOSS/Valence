import { Menu } from '@base-ui/react/menu';
import { Check } from '@keyline-icons/react';
import type { ComponentProps, ReactNode } from 'react';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';

type DropdownCheckboxItemProps = Omit<
  ComponentProps<typeof Menu.CheckboxItem>,
  'className' | 'children'
> & { children: ReactNode; icon?: Glyph | undefined };

const DropdownCheckboxItem = ({ children, icon: Icon, ...rest }: DropdownCheckboxItemProps) => (
  <Menu.CheckboxItem {...rest} className="dd-item">
    {Icon ? <Icon aria-hidden="true" /> : null}
    <span className="dd-label">{children}</span>
    <Menu.CheckboxItemIndicator className="dd-end">
      <Check aria-hidden="true" />
    </Menu.CheckboxItemIndicator>
  </Menu.CheckboxItem>
);
DropdownCheckboxItem.displayName = 'DropdownCheckboxItem';

export { DropdownCheckboxItem };
