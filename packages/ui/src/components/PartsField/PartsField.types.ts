import type { ReactNode } from 'react';

type FieldPart = {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  after?: string;
  isFilling?: boolean;
};

type PartsFieldProps = {
  label: string;
  parts: readonly FieldPart[];
  onCommit: () => void;
  trailing?: ReactNode;
  isInvalid?: boolean;
  hasFocusOnMount?: boolean;
  className?: string;
};

export type { FieldPart, PartsFieldProps };
