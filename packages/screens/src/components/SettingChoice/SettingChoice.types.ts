import type { MenuOption } from '@ValenceUI/OptionMenu.types';

type SettingChoiceProps = {
  label: string;
  options: readonly MenuOption[];
  selectedId: string;
  onSelect: (id: string) => void;
  isFull?: boolean;
};

export type { SettingChoiceProps };
