import { Menu } from '@base-ui/react/menu';
import { Check } from '@keyline-icons/react';
import type { ComponentProps, ReactNode } from 'react';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';
import { dropdownDetailStyles } from '@ValenceLabs/core/components/Dropdown/dropdownDetailStyles';
import { dropdownEndStyles } from '@ValenceLabs/core/components/Dropdown/dropdownEndStyles';
import { dropdownItemStyles } from '@ValenceLabs/core/components/Dropdown/dropdownItemStyles';
import { dropdownLabelStyles } from '@ValenceLabs/core/components/Dropdown/dropdownLabelStyles';

type DropdownRadioItemProps = Omit<
  ComponentProps<typeof Menu.RadioItem>,
  'className' | 'children'
> & { children: ReactNode; icon?: Glyph | undefined; detail?: string | undefined };

/** One of a menu's choices where only one can be chosen, ticked while it is, with an optional note at its end. */
const DropdownRadioItem = ({ children, icon: Icon, detail, ...rest }: DropdownRadioItemProps) => (
  <Menu.RadioItem {...rest} className={dropdownItemStyles()}>
    {Icon ? <Icon aria-hidden="true" /> : null}
    <span className={dropdownLabelStyles()}>{children}</span>
    {detail === undefined ? null : <span className={dropdownDetailStyles()}>{detail}</span>}
    <Menu.RadioItemIndicator className={dropdownEndStyles()}>
      <Check aria-hidden="true" />
    </Menu.RadioItemIndicator>
  </Menu.RadioItem>
);
DropdownRadioItem.displayName = 'DropdownRadioItem';

export { DropdownRadioItem };
