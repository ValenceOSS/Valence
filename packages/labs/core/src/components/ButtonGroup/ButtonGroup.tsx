import type { ReactNode } from 'react';
import type { ButtonVariant } from '@ValenceLabs/core/components/Button/Button.types';
import '@ValenceLabs/core/components/Button/button.css';

type ButtonGroupProps = { label: string; variant?: ButtonVariant | undefined; children: ReactNode };

const ButtonGroup = ({ label, variant, children }: ButtonGroupProps) => (
  <div role="group" aria-label={label} className="v-btn-group" data-variant={variant}>
    {children}
  </div>
);
ButtonGroup.displayName = 'ButtonGroup';

export { ButtonGroup };
