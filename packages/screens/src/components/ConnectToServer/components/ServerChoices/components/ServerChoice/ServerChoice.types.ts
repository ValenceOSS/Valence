import type { ServerChoice as Choice } from '@ValenceScreens/components/ConnectToServer/components/ServerChoices/ServerChoices.types';

type ServerChoiceProps = {
  choice: Choice;
  onChoose: (address: string) => void;
  isDisabled: boolean;
};

export type { ServerChoiceProps };
