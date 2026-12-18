import { Select as BaseSelect } from '@base-ui/react/select';
import type { ReactNode } from 'react';
import { dropdownGroupLabelStyles } from '@ValenceLabs/core/components/Dropdown/dropdownGroupLabelStyles';

/** Options that belong together under a small heading. */
const SelectGroup = ({ label, children }: { label?: string | undefined; children: ReactNode }) => (
  <BaseSelect.Group>
    {label ? (
      <BaseSelect.GroupLabel className={dropdownGroupLabelStyles()}>{label}</BaseSelect.GroupLabel>
    ) : null}
    {children}
  </BaseSelect.Group>
);
SelectGroup.displayName = 'SelectGroup';

export { SelectGroup };
