import type { ComponentProps, ReactNode } from 'react';
import type { Field as BaseField } from '@base-ui/react/field';
import type { StandardSchema } from '@ValenceLabs/core/components/Form/StandardSchema';

type BaseRootProps = ComponentProps<typeof BaseField.Root>;

type FieldValue = Parameters<NonNullable<BaseRootProps['validate']>>[0];

type ValidityKey =
  | 'valueMissing'
  | 'typeMismatch'
  | 'patternMismatch'
  | 'tooShort'
  | 'tooLong'
  | 'rangeUnderflow'
  | 'rangeOverflow'
  | 'stepMismatch'
  | 'badInput';

type FieldProps = Omit<BaseRootProps, 'children' | 'className' | 'render'> & {
  label: string;
  description?: ReactNode | undefined;
  error?: string | undefined;
  schema?: StandardSchema<FieldValue> | undefined;
  messages?: Partial<Record<ValidityKey, string>> | undefined;
  optional?: ReactNode | undefined;
  aside?: ReactNode | undefined;
  hideLabel?: boolean | undefined;
  className?: string | undefined;
  children: ReactNode;
};

export type { FieldProps, FieldValue, ValidityKey };
