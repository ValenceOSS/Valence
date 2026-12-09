import type { MenuOption } from '@ValenceUI/OptionMenu.types';

type WaitRowProps = {
  title: string;
  description: string;
  choices: readonly MenuOption[];
  value: number | null;
  most: number;
  onChange: (next: number | null) => void;
};

export type { WaitRowProps };
