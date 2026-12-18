import { Menu } from '@base-ui/react/menu';
import type { ComponentProps } from 'react';

const DropdownRadioGroup = (props: ComponentProps<typeof Menu.RadioGroup>) => (
  <Menu.RadioGroup {...props} />
);
DropdownRadioGroup.displayName = 'DropdownRadioGroup';

export { DropdownRadioGroup };
