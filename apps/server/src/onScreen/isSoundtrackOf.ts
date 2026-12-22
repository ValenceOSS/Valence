import { webNameKey } from '@ValenceServer/music/web/webNameKey';

const SOUNDTRACK =
  /\b(?:soundtrack|sound track|motion picture|score|ost|music from|songs from|series)\b/u;

const NOT_THE_RECORDINGS =
  /\b(?:karaoke|tribute|lullaby|made famous|cover version|piano version)\b/u;

const wordsOf = (name: string): string => ` ${name.replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `;

/**
 * Whether an album is, by its name, the music of a film or a show, and not somebody else playing it.
 * It need not be the right film's: a song is only shown once it has been heard in the film itself.
 *
 * @param album - The album's title.
 * @param title - The film's or show's.
 * @returns Whether it is.
 */
const isSoundtrackOf = (album: string, title: string): boolean => {
  const named = webNameKey(album);
  const wanted = wordsOf(webNameKey(title)).trim();

  return (
    wanted !== '' &&
    wordsOf(named).includes(` ${wanted} `) &&
    SOUNDTRACK.test(named) &&
    !NOT_THE_RECORDINGS.test(named)
  );
};

export { isSoundtrackOf };
