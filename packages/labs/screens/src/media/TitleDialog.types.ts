import type { Film } from '@ValenceLabs/screens/media/Film.types';
import type { Person } from '@ValenceLabs/screens/media/Person.types';

type TitleDialogProps = {
  film: Film;
  like: readonly Film[];
  cast: readonly Person[];
  open: boolean;
  onClose: () => void;
  onOpen: (film: Film) => void;
  frame: HTMLElement;
};

export type { TitleDialogProps };
