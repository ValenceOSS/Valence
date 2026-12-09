import type { WaitUnit } from '@ValenceScreens/admin/WaitUnit';

type CustomWaitProps = {
  label: string;
  value: number | null;
  isChosen: boolean;
  unit: WaitUnit;
  most: number;
  onCommit: (wait: number) => void;
};

export type { CustomWaitProps };
