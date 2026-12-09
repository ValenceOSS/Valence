import type { MenuOption } from '@ValenceUI/OptionMenu.types';
import type { WaitUnit } from '@ValenceScreens/admin/WaitUnit';

type WaitRowProps = {
  title: string;
  description: string;
  choices: readonly MenuOption[];
  value: number | null;
  unit: WaitUnit;
  most: number;
  onChange: (next: number | null) => void;
};

export type { WaitRowProps };
