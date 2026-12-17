import { Menu } from '@base-ui/react/menu';
import { Check } from '@keyline-icons/react';
import type { ComponentProps, ReactNode } from 'react';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';

type DropdownRadioItemProps = Omit<
  ComponentProps<typeof Menu.RadioItem>,
  'className' | 'children'
> & { children: ReactNode; icon?: Glyph | undefined };

const DropdownRadioItem = ({ children, icon: Icon, ...rest }: DropdownRadioItemProps) => (
  <Menu.RadioItem {...rest} className="dd-item">
    {Icon ? <Icon aria-hidden="true" /> : null}
    <span className="dd-label">{children}</span>
    <Menu.RadioItemIndicator className="dd-end">
      <Check aria-hidden="true" />
    </Menu.RadioItemIndicator>
  </Menu.RadioItem>
);
DropdownRadioItem.displayName = 'DropdownRadioItem';

export { DropdownRadioItem };
