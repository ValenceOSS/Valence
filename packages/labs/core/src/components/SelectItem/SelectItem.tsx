import { Select as BaseSelect } from '@base-ui/react/select';
import { Check } from '@keyline-icons/react';
import type { SelectItemProps } from '@ValenceLabs/core/components/Select/Select.types';
import { dropdownEndStyles } from '@ValenceLabs/core/components/Dropdown/dropdownEndStyles';
import { dropdownItemStyles } from '@ValenceLabs/core/components/Dropdown/dropdownItemStyles';
import { dropdownLabelStyles } from '@ValenceLabs/core/components/Dropdown/dropdownLabelStyles';
import { dropdownDetailStyles } from '@ValenceLabs/core/components/Dropdown/dropdownDetailStyles';

/** One option in a Select, with an optional icon and a quieter detail beside its name. */
const SelectItem = ({ value, children, icon: Icon, detail, ...rest }: SelectItemProps) => (
  <BaseSelect.Item {...rest} value={value} className={dropdownItemStyles()}>
    {Icon ? <Icon aria-hidden="true" /> : null}
    <BaseSelect.ItemText className={dropdownLabelStyles()}>{children}</BaseSelect.ItemText>
    {detail === undefined ? null : <span className={dropdownDetailStyles()}>{detail}</span>}
    <BaseSelect.ItemIndicator className={dropdownEndStyles()}>
      <Check aria-hidden="true" />
    </BaseSelect.ItemIndicator>
  </BaseSelect.Item>
);
SelectItem.displayName = 'SelectItem';

export { SelectItem };
