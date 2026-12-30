import type { PersonOnScreen } from '@ValenceContracts/schemas/OnScreen';

type OnScreenPersonProps = {
  person: PersonOnScreen;
  onOpen: (personId: number) => void;
};

export type { OnScreenPersonProps };
