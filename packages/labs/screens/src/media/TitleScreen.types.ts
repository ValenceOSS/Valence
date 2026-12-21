import type { Film } from '@ValenceLabs/screens/media/Film.types';
import type { HomeScreenProps } from '@ValenceLabs/screens/media/HomeScreen.types';
import type { Person } from '@ValenceLabs/screens/media/Person.types';

type TitleScreenProps = Omit<HomeScreenProps, 'onOpen' | 'held' | 'frame' | 'children'> & {
  film: Film;
  like: readonly Film[];
  cast: readonly Person[];
};

export type { TitleScreenProps };
