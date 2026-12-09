import type { WaitUnit } from '@ValenceScreens/admin/WaitUnit';

type CustomWaitProps = {
  label: string;
  value: number | null;
  unit: WaitUnit;
  most: number;
  onCommit: (wait: number) => void;
};

export type { CustomWaitProps };
