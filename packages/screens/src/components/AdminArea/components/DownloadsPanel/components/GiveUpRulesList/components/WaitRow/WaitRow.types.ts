import type { WaitOption } from '@ValenceScreens/admin/WaitOption';

type WaitRowProps = {
  title: string;
  description: string;
  choices: readonly WaitOption[];
  value: number | null;
  most: number;
  onChange: (next: number | null) => void;
};

export type { WaitRowProps };
