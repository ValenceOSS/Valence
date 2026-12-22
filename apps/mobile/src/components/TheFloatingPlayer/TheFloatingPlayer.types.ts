import type { Heard } from '@ValenceClient/books/heardLast';
import type { ABesideTheTabs } from '@ValenceMobile/components/TheTabs/besideTheTabs.types';

type TheFloatingPlayerProps = {
  isShown: boolean;
  liftedBy: number;
  beside: ABesideTheTabs | null;
  onOpen: (heard: Heard) => void;
};

export type { TheFloatingPlayerProps };
