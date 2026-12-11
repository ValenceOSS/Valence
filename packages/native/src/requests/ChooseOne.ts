type OneChoice = {
  title: string;
  message: string;
  options: string[];
  cancelButtonIndex: number;
};

type ChooseOne = (choice: OneChoice, onPicked: (index: number) => void) => void;

export type { ChooseOne, OneChoice };
