import type { ComponentProps, ReactNode } from 'react';
import '@ValenceLabs/core/components/Field/field.css';

type LabelProps = ComponentProps<'label'> & {
  optional?: ReactNode | undefined;
  disabled?: boolean | undefined;
};

/** The name of a control, in the same face Field uses, for a control that stands outside a Field. */
const Label = ({ optional, disabled = false, className, children, ...rest }: LabelProps) => (
  <label
    {...rest}
    className={['v-field-label', className].filter(Boolean).join(' ')}
    data-disabled={disabled || undefined}
  >
    {children}
    {optional === undefined ? null : <span className="v-label-optional">{optional}</span>}
  </label>
);
Label.displayName = 'Label';

export { Label };
