import { Select as BaseSelect } from '@base-ui/react/select';
import { Check } from '@keyline-icons/react';
import type { SelectItemProps } from '@ValenceLabs/core/components/Select/Select.types';

/** One option in a Select, with an optional icon and a quieter detail beside its name. */
const SelectItem = ({ value, children, icon: Icon, detail, ...rest }: SelectItemProps) => (
  <BaseSelect.Item {...rest} value={value} className="dd-item">
    {Icon ? <Icon aria-hidden="true" /> : null}
    <BaseSelect.ItemText className="dd-label">{children}</BaseSelect.ItemText>
    {detail === undefined ? null : <span className="dd-detail">{detail}</span>}
    <BaseSelect.ItemIndicator className="dd-end">
      <Check aria-hidden="true" />
    </BaseSelect.ItemIndicator>
  </BaseSelect.Item>
);
SelectItem.displayName = 'SelectItem';

export { SelectItem };
