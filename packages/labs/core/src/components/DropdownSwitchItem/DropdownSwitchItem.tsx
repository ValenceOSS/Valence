import { Menu } from '@base-ui/react/menu';
import { useState, type ComponentProps, type ReactNode } from 'react';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';
import { SwitchMark } from '@ValenceLabs/core/components/SwitchMark/SwitchMark';
import { dropdownItemStyles } from '@ValenceLabs/core/components/Dropdown/dropdownItemStyles';
import { dropdownLabelStyles } from '@ValenceLabs/core/components/Dropdown/dropdownLabelStyles';

type DropdownSwitchItemProps = Omit<
  ComponentProps<typeof Menu.CheckboxItem>,
  'className' | 'children'
> & { children: ReactNode; icon?: Glyph | undefined };

/** A menu item that turns a setting on or off, showing Switch's own track and knob at its end. */
const DropdownSwitchItem = ({
  children,
  icon: Icon,
  checked,
  defaultChecked = false,
  onCheckedChange,
  ...rest
}: DropdownSwitchItemProps) => {
  const [inner, setInner] = useState(defaultChecked);
  const on = checked ?? inner;
  return (
    <Menu.CheckboxItem
      {...rest}
      checked={on}
      onCheckedChange={(next, details) => {
        setInner(next);
        onCheckedChange?.(next, details);
      }}
      className={dropdownItemStyles()}
      role="menuitemcheckbox"
    >
      {Icon ? <Icon aria-hidden="true" /> : null}
      <span className={dropdownLabelStyles()}>{children}</span>
      <SwitchMark checked={on} />
    </Menu.CheckboxItem>
  );
};
DropdownSwitchItem.displayName = 'DropdownSwitchItem';

export { DropdownSwitchItem };
