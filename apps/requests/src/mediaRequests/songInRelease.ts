import { MOST_RELEASE_NAME_CHARACTERS } from '@ValenceCore/releases/MOST_RELEASE_NAME_CHARACTERS';
import { marksAnotherVersion } from '@ValenceCore/releases/marksAnotherVersion';
import { reduceTitle } from '@ValenceCore/releases/reduceTitle';
import { albumsInRelease } from '@ValenceRequests/mediaRequests/albumsInRelease';
import { isSameTitle } from '@ValenceRequests/mediaRequests/isSameTitle';
import type { MediaRequestRecord } from '@ValenceRequests/mediaRequests/MediaRequestRecord';
import type { RequestItemRecord } from '@ValenceRequests/mediaRequests/RequestItemRecord';

const DASHES = /\s+-\s+|-/g;

const TRACK_NUMBER = /^\s*(?:\d{1,2}[-.])?\d{1,3}(?:\s*[-._)]\s*|\s+)/;

const BRACKETED = /\s*[([][^()[\]]*[)\]]\s*$/;

const NOTES = /[([]([^()[\]]*)[)\]]/g;

/**
 * One part of a release's name, without the track number before it or the brackets after it,
 * as in `03 Jóga [FLAC]`, but keeping brackets that mark another recording, as in `Jóga (Live)`.
 *
 * @param part - The part.
 * @returns What it names.
 */
const bareOf = (part: string): string => {
  const shorter = part
    .replace(BRACKETED, (note) => (marksAnotherVersion(note) ? note : ''))
    .replace(TRACK_NUMBER, '')
    .trim();

  return shorter === part.trim() || shorter === '' ? shorter : bareOf(shorter);
};

/**
 * Whether a part of a release's name is the song with a note marking another recording of it, as
 * in `Jóga (Radio Edit)`, where the song asked for is not itself named so.
 *
 * @param part - The part, bare of its track number and other notes.
 * @param song - The song's title.
 * @returns Whether it is another recording of the song.
 */
const isAnotherRecordingOf = (part: string, song: string): boolean => {
  const note = BRACKETED.exec(part)?.[0];

  return (
    note !== undefined &&
    marksAnotherVersion(note) &&
    !isSameTitle(part, song) &&
    isSameTitle(part.slice(0, part.length - note.length).trim(), song)
  );
};

/**
 * Whether a release holds the one song a request asks for: one whose name gives the artist and
 * then the song, as its single does, or the album it is on, as the album does — named `Artist -
 * Album` as most name them, as a scene release names it, or as Soulseek names a song in a folder,
 * `Artist - Album - 03 - Song`. Where the artist is not checked, as when a release was picked by
 * hand, the song or the album alone is. A name that gives the song as another recording, such as a
 * radio edit or a live take, never holds it, and nor does one whose notes make the whole release
 * another version, as `Album (Live)` or `Song (Remixes)` do, unless the song is itself named so.
 *
 * @param request - The song asked for, the album it is on, and who by.
 * @param items - What it waits for: the song.
 * @param given - The release's whole name, not the title read from it, which stops at the first
 *   number and so before a song's; five hundred characters of it are read.
 * @param isArtistChecked - Whether the release must name the artist.
 * @returns The song where the release holds it, and nothing otherwise.
 */
const songInRelease = <Item extends Pick<RequestItemRecord, 'id' | 'title'>>(
  request: Pick<MediaRequestRecord, 'title' | 'artistName' | 'aliases' | 'song'>,
  items: readonly Item[],
  given: string,
  isArtistChecked = true,
): Item[] => {
  const title = given.slice(0, MOST_RELEASE_NAME_CHARACTERS);
  const named = [
    request.title,
    ...(request.song === undefined || request.song === null ? [] : [request.song.album]),
  ];
  const artists = [request.artistName ?? request.title, ...request.aliases];
  const parts = title.split(DASHES).map(bareOf);

  if (
    parts.some((part) => isAnotherRecordingOf(part, request.title)) ||
    [...title.matchAll(NOTES)].some(
      ([, note = '']) =>
        marksAnotherVersion(note) && !reduceTitle(request.title).includes(reduceTitle(note)),
    )
  ) {
    return [];
  }

  const asAlbum = albumsInRelease(
    request,
    named.map((one) => ({ id: one, title: one })),
    title,
    isArtistChecked,
  );

  if (asAlbum.length > 0) {
    return [...items];
  }

  const afterArtist = isArtistChecked
    ? parts.findIndex((part) => artists.some((artist) => isSameTitle(part, artist)))
    : -1;

  if (isArtistChecked && afterArtist === -1) {
    return [];
  }

  return parts.slice(afterArtist + 1).some((part) => named.some((one) => isSameTitle(part, one)))
    ? [...items]
    : [];
};

export { songInRelease };
