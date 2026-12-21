import { Menu } from '@base-ui/react/menu';
import type { ReactNode } from 'react';
import { dropdownGroupLabelStyles } from '@ValenceLabs/core/components/Dropdown/dropdownGroupLabelStyles';

const DropdownGroup = ({
  label,
  children,
}: {
  label?: string | undefined;
  children: ReactNode;
}) => (
  <Menu.Group>
    {label ? (
      <Menu.GroupLabel className={dropdownGroupLabelStyles()}>{label}</Menu.GroupLabel>
    ) : null}
    {children}
  </Menu.Group>
);
DropdownGroup.displayName = 'DropdownGroup';

export { DropdownGroup };
