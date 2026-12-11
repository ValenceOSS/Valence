import type { MenuOption } from '@ValenceUI/OptionMenu.types';

type WaitChoiceProps = {
  label: string;
  choices: readonly MenuOption[];
  value: number | null | undefined;
  most: number;
  lead?: MenuOption;
  leadWait?: number | null;
  onChange: (next: number | null | undefined) => void;
};

export type { WaitChoiceProps };
