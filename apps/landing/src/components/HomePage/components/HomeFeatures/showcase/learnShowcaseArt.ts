import { artworkAddresses } from '@ValenceClient/library/artworkAddresses';
import { CONTINUE_WATCHING } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/CONTINUE_WATCHING';
import { RECENTLY_ADDED } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/RECENTLY_ADDED';
import { tmdbArt } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/tmdbArt';

/**
 * Tells the app's own cards to draw the landing's still films with their TMDB pictures, named as a
 * server names them, so a card asks TMDB rather than a server that is not there.
 */
const learnShowcaseArt = (): void => {
  artworkAddresses.learn(
    [...CONTINUE_WATCHING, ...RECENTLY_ADDED].map((film) => ({
      id: film.media.id,
      artwork: {
        poster: `${tmdbArt('w342', film.poster)}?`,
        ...(film.backdrop === undefined ? {} : { backdrop: `${tmdbArt('w780', film.backdrop)}?` }),
      },
    })),
  );
};

export { learnShowcaseArt };
