import { Menu } from '@base-ui/react/menu';
import type { ComponentProps, ReactNode } from 'react';
import type { Glyph } from '../Glyph';

type DropdownSwitchItemProps = Omit<ComponentProps<typeof Menu.CheckboxItem>, 'className' | 'children'> & { children: ReactNode; icon?: Glyph };

const DropdownSwitchItem = ({ children, icon: Icon, ...rest }: DropdownSwitchItemProps) => (
  <Menu.CheckboxItem {...rest} className="dd-item" role="menuitemcheckbox">
    {Icon ? <Icon aria-hidden="true" /> : null}
    <span className="dd-label">{children}</span>
    <span className="dd-switch" aria-hidden="true" />
  </Menu.CheckboxItem>
);
DropdownSwitchItem.displayName = 'DropdownSwitchItem';

export { DropdownSwitchItem };
