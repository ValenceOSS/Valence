import type { HomeScreenProps } from '@ValenceLabs/screens/media/HomeScreen.types';
import { FILMS } from '@ValenceLabs/screens/testing/FILMS';

const HOME = {
  featured: FILMS,
  watching: [FILMS[0]],
  added: FILMS,
  director: { name: 'Denis Villeneuve', films: [FILMS[1]] },
  profile: { name: 'Sam', src: '/art/sam.webp' },
  href: '#/home',
  downloading: 2,
  unread: 14,
} satisfies HomeScreenProps;

export { HOME };
