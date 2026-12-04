type AServerChoiceProps = {
  name: string;
  address: string;
  logo: string | null;
  onChoose: (address: string) => void;
};

export type { AServerChoiceProps };
