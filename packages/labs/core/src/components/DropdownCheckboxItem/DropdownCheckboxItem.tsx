import { Menu } from '@base-ui/react/menu';
import { Check } from '@keyline-icons/react';
import type { ComponentProps, ReactNode } from 'react';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';
import { dropdownEndStyles } from '@ValenceLabs/core/components/Dropdown/dropdownEndStyles';
import { dropdownItemStyles } from '@ValenceLabs/core/components/Dropdown/dropdownItemStyles';
import { dropdownLabelStyles } from '@ValenceLabs/core/components/Dropdown/dropdownLabelStyles';

type DropdownCheckboxItemProps = Omit<
  ComponentProps<typeof Menu.CheckboxItem>,
  'className' | 'children'
> & { children: ReactNode; icon?: Glyph | undefined };

const DropdownCheckboxItem = ({ children, icon: Icon, ...rest }: DropdownCheckboxItemProps) => (
  <Menu.CheckboxItem {...rest} className={dropdownItemStyles()}>
    {Icon ? <Icon aria-hidden="true" /> : null}
    <span className={dropdownLabelStyles()}>{children}</span>
    <Menu.CheckboxItemIndicator className={dropdownEndStyles()}>
      <Check aria-hidden="true" />
    </Menu.CheckboxItemIndicator>
  </Menu.CheckboxItem>
);
DropdownCheckboxItem.displayName = 'DropdownCheckboxItem';

export { DropdownCheckboxItem };
