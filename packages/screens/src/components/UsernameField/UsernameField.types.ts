import type { HTMLInputAutoCompleteAttribute, KeyboardEvent } from 'react';

type UsernameFieldProps = {
  value: string;
  onValueChange: (value: string) => void;
  userId?: string;
  current?: string | null;
  isOptional?: boolean;
  checksAvailability?: boolean;
  autoComplete?: HTMLInputAutoCompleteAttribute;
  problem?: string;
  isLabelHidden?: boolean;
  onBlur?: () => void;
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void;
  descriptionPlacement?: 'above' | 'below';
  className?: string;
};

export type { UsernameFieldProps };
