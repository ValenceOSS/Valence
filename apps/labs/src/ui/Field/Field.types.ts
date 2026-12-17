import type { ComponentProps, ReactNode } from 'react';
import type { Field as BaseField } from '@base-ui/react/field';
import type { StandardSchema } from '../Form/StandardSchema';

type BaseRootProps = ComponentProps<typeof BaseField.Root>;

type FieldValue = Parameters<NonNullable<BaseRootProps['validate']>>[0];

type ValidityKey = 'valueMissing' | 'typeMismatch' | 'patternMismatch' | 'tooShort' | 'tooLong' | 'rangeUnderflow' | 'rangeOverflow' | 'stepMismatch' | 'badInput';

type FieldProps = Omit<BaseRootProps, 'children' | 'className' | 'render'> & {
  label: string;
  description?: ReactNode;
  error?: string;
  schema?: StandardSchema<FieldValue>;
  messages?: Partial<Record<ValidityKey, string>>;
  optional?: ReactNode;
  aside?: ReactNode;
  hideLabel?: boolean;
  className?: string;
  children: ReactNode;
};

export type { FieldProps, FieldValue, ValidityKey };
