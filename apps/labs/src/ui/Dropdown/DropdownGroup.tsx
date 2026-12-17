import { Menu } from '@base-ui/react/menu';
import type { ReactNode } from 'react';

const DropdownGroup = ({ label, children }: { label?: string; children: ReactNode }) => (
  <Menu.Group>
    {label ? <Menu.GroupLabel className="dd-glabel">{label}</Menu.GroupLabel> : null}
    {children}
  </Menu.Group>
);
DropdownGroup.displayName = 'DropdownGroup';

export { DropdownGroup };
