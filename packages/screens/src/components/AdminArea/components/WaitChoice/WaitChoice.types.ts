import type { MenuOption } from '@ValenceUI/OptionMenu.types';
import type { WaitUnit } from '@ValenceScreens/admin/WaitUnit';

type WaitChoiceProps = {
  label: string;
  choices: readonly MenuOption[];
  value: number | null | undefined;
  unit: WaitUnit;
  most: number;
  lead?: MenuOption;
  onChange: (next: number | null | undefined) => void;
};

export type { WaitChoiceProps };
