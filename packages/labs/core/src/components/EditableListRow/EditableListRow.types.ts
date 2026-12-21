import type { ReactNode } from 'react';

type EditableListRowProps = {
  children: ReactNode;
  onRemove: () => void;
  removeLabel?: string | undefined;
  className?: string | undefined;
};

export type { EditableListRowProps };
