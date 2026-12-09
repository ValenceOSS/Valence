import type { WaitUnit } from '@ValenceScreens/admin/WaitUnit';

type CustomWaitProps = {
  label: string;
  value: number | null;
  unit: WaitUnit;
  most: number;
  hasFocusOnMount: boolean;
  onCommit: (wait: number) => void;
};

export type { CustomWaitProps };
