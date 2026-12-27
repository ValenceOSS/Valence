type SettingOption = {
  id: string;
  label: string;
  detail?: string | undefined;
};

type SettingChoiceProps = {
  label: string;
  options: readonly SettingOption[];
  selectedId: string;
  onSelect: (id: string) => void;
  isFull?: boolean;
};

export type { SettingChoiceProps, SettingOption };
