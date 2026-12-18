import { CheckboxGroup as BaseCheckboxGroup } from '@base-ui/react/checkbox-group';
import { useId } from 'react';
import type { CheckboxGroupProps } from '@ValenceLabs/core/components/Checkbox/Checkbox.types';
import { fieldLabelStyles } from '@ValenceLabs/core/components/Field/fieldLabelStyles';
import { fieldNoteStyles } from '@ValenceLabs/core/components/Field/fieldNoteStyles';
import '@ValenceLabs/core/components/Checkbox/checkbox.css';

/** Checkboxes that choose several of a set, with a "select all" Checkbox (given parent) that ticks, clears or shows a mix of the rest. */
const CheckboxGroup = ({
  label,
  description,
  look = 'stack',
  className,
  children,
  ...rest
}: CheckboxGroupProps) => {
  const labelId = useId();
  const descId = useId();
  return (
    <BaseCheckboxGroup
      {...rest}
      className={['v-check-group', className].filter(Boolean).join(' ')}
      data-look={look}
      {...(label === undefined ? {} : { 'aria-labelledby': labelId })}
      {...(description === undefined ? {} : { 'aria-describedby': descId })}
    >
      {label === undefined ? null : (
        <span id={labelId} className={fieldLabelStyles()}>
          {label}
        </span>
      )}
      {description === undefined ? null : (
        <span id={descId} className={fieldNoteStyles()}>
          {description}
        </span>
      )}
      <span className="v-check-items">{children}</span>
    </BaseCheckboxGroup>
  );
};
CheckboxGroup.displayName = 'CheckboxGroup';

export { CheckboxGroup };
