import { isSameTitle } from '@ValenceRequests/mediaRequests/isSameTitle';

const NUMBERED = /^\s*(?:\d{1,2}[-.])?(\d{1,3})(?:\s*[-._)]\s*|\s+|$)(.*)$/;

/**
 * A track's place and title, as its file's name gives them, as in `CD1/06 - Comfortably Numb.flac`.
 *
 * @param name - The file's name, with any folders before it.
 * @returns Its place, where the name numbers it, and its title.
 */
const namedAs = (name: string): { place: number | null; title: string } => {
  const base = name.slice(Math.max(name.lastIndexOf('/'), name.lastIndexOf('\\')) + 1);
  const stem = base.includes('.') ? base.slice(0, base.lastIndexOf('.')) : base;
  const numbered = NUMBERED.exec(stem);

  return numbered === null
    ? { place: null, title: stem }
    : { place: Number(numbered[1]), title: numbered[2] ?? '' };
};

/**
 * Which of an album's tracks to leave out of a download for the one song on it that was asked for:
 * every track but the song, where the files' names say which it is — by its title, or else by its
 * place on the album, where only one track has that place. Where the names don't say, nothing is
 * left out, and the song is found by its tags once the album has arrived.
 *
 * @param tracks - The names of the download's tracks.
 * @param song - The song's title and its place on the album.
 * @returns The tracks to leave out.
 */
const tracksBesideSong = (
  tracks: readonly string[],
  song: { title: string; place: number | null },
): string[] => {
  const named = tracks.map((track) => ({ track, ...namedAs(track) }));
  const byTitle = named.filter((one) => isSameTitle(one.title, song.title));
  const byPlace = named.filter((one) => song.place !== null && one.place === song.place);
  const keeping = byTitle.length > 0 ? byTitle : byPlace.length === 1 ? byPlace : [];

  return keeping.length === 0
    ? []
    : named.filter((one) => !keeping.includes(one)).map((one) => one.track);
};

export { tracksBesideSong };
