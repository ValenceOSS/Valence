import type { ReactNode } from 'react';
import type { ButtonVariant } from './Button.types';
import './button.css';

type ButtonGroupProps = { label: string; variant?: ButtonVariant; children: ReactNode };

const ButtonGroup = ({ label, variant, children }: ButtonGroupProps) => (
  <div role="group" aria-label={label} className="v-btn-group" data-variant={variant}>
    {children}
  </div>
);
ButtonGroup.displayName = 'ButtonGroup';

export { ButtonGroup };
