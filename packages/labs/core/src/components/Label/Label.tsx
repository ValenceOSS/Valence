import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@ValenceLabs/core/functions/cn';
import { fieldLabelStyles } from '@ValenceLabs/core/components/Field/fieldLabelStyles';
import { fieldOptionalStyles } from '@ValenceLabs/core/components/Field/fieldOptionalStyles';

type LabelProps = ComponentProps<'label'> & {
  optional?: ReactNode | undefined;
  disabled?: boolean | undefined;
};

/** The name of a control, in the same face Field uses, for a control that stands outside a Field. */
const Label = ({ optional, disabled = false, className, children, ...rest }: LabelProps) => (
  <label
    {...rest}
    className={cn(fieldLabelStyles(), className)}
    data-disabled={disabled || undefined}
  >
    {children}
    {optional === undefined ? null : <span className={fieldOptionalStyles()}>{optional}</span>}
  </label>
);
Label.displayName = 'Label';

export { Label };
