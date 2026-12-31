type ChosenSearch = {
  words: string;
};

type TheSearchBoxProps = {
  chosen?: ChosenSearch | null;
  onSubmit?: (words: string) => void;
  placeholder: string;
  onSettle: (searchingFor: string) => void;
  isCapsule?: boolean;
  isShown?: boolean;
};

export type { ChosenSearch, TheSearchBoxProps };
