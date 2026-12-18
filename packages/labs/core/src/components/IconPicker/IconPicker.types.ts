type PickedIcon = { kind: 'icon'; name: string; colour: string } | { kind: 'emoji'; emoji: string };

type IconPickerProps = {
  label: string;
  value: PickedIcon | null;
  onValueChange: (value: PickedIcon | null) => void;
  colours?: readonly { name: string; value: string }[];
  keep?: { label: string; value: PickedIcon };
  removeLabel?: string | undefined;
  className?: string | undefined;
};

export type { IconPickerProps, PickedIcon };
