import { SHOWCASE_FILMS } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/SHOWCASE_FILMS';
import { SHOWCASE_STORIES } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/SHOWCASE_STORIES';

/**
 * Everything the landing's still server says about one of its films, as the app asks for a title.
 *
 * @param mediaId - The film.
 * @returns The film in full, or nothing where it has no such film.
 */
const showcaseDetailOf = (mediaId: string): object | null => {
  const film = SHOWCASE_FILMS.find((one) => one.id === mediaId);

  if (film === undefined) {
    return null;
  }

  const story = SHOWCASE_STORIES[film.title];

  return {
    ...film,
    container: 'mkv',
    videoBitDepth: 10,
    canCopySegments: true,
    bitrateKbps: 24000,
    videoLevel: 153,
    videoRefFrames: 4,
    videoCodecTag: 'hvc1',
    videoPixelAspect: '1:1',
    audioStreams: [],
    subtitleStreams: [],
    metadata: {
      overview: story?.overview ?? null,
      rating: story?.rating ?? null,
      genres: story?.genres ?? [],
      hasPoster: film.hasPoster,
      hasBackdrop: film.hasBackdrop,
      hasLogo: film.hasLogo,
    },
  };
};

export { showcaseDetailOf };
