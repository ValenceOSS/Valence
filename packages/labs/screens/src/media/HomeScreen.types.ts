import type { ReactNode, Ref } from 'react';
import type { Film } from '@ValenceLabs/screens/media/Film.types';
import type { Profile } from '@ValenceLabs/screens/media/Profile.types';

type HomeScreenProps = {
  featured: readonly [Film, ...Film[]];
  watching: readonly Film[];
  added: readonly Film[];
  director: { name: string; films: readonly Film[] };
  profile: Profile;
  href: string;
  downloading: number;
  unread: number;
  onOpen?: ((film: Film) => void) | undefined;
  held?: boolean | undefined;
  frame?: Ref<HTMLDivElement> | undefined;
  children?: ReactNode | undefined;
};

export type { HomeScreenProps };
