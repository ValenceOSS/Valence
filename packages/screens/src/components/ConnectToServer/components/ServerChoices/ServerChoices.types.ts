type ServerChoice = {
  address: string;
  label: string;
  detail?: string;
  logo?: string | null;
  backdrop?: string | null;
};

type ServerChoicesProps = {
  title: string;
  choices: readonly ServerChoice[];
  onChoose: (address: string) => void;
  isDisabled?: boolean;
};

export type { ServerChoice, ServerChoicesProps };
