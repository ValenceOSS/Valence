import { Menu } from '@base-ui/react/menu';
import { Check } from '@keyline-icons/react';
import type { ComponentProps, ReactNode } from 'react';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';
import { dropdownEndStyles } from '@ValenceLabs/core/components/Dropdown/dropdownEndStyles';
import { dropdownItemStyles } from '@ValenceLabs/core/components/Dropdown/dropdownItemStyles';
import { dropdownLabelStyles } from '@ValenceLabs/core/components/Dropdown/dropdownLabelStyles';

type DropdownRadioItemProps = Omit<
  ComponentProps<typeof Menu.RadioItem>,
  'className' | 'children'
> & { children: ReactNode; icon?: Glyph | undefined };

const DropdownRadioItem = ({ children, icon: Icon, ...rest }: DropdownRadioItemProps) => (
  <Menu.RadioItem {...rest} className={dropdownItemStyles()}>
    {Icon ? <Icon aria-hidden="true" /> : null}
    <span className={dropdownLabelStyles()}>{children}</span>
    <Menu.RadioItemIndicator className={dropdownEndStyles()}>
      <Check aria-hidden="true" />
    </Menu.RadioItemIndicator>
  </Menu.RadioItem>
);
DropdownRadioItem.displayName = 'DropdownRadioItem';

export { DropdownRadioItem };
