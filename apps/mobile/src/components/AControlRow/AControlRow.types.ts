type AControlRowProps = {
  title: string;
  detail: string;
  label: string;
  isOn: boolean;
  onToggle: (isOn: boolean) => void;
};

export type { AControlRowProps };
