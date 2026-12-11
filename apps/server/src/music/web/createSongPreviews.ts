import { z } from 'zod';
import { splitArtists } from '@ValenceServer/music/splitArtists';
import { webNameKey } from '@ValenceServer/music/web/webNameKey';
import { readDeezerPreviewLink } from '@ValenceServer/music/web/deezer/readDeezerPreviewLink';
import { rememberFor } from '@ValenceServer/smart/rememberFor';
import type { AnswerKeeper } from '@ValenceServer/sources/createAnswerKeeper';
import type { MusicWeb } from '@ValenceServer/music/web/createMusicWeb';
import type { SongFound } from '@ValenceServer/music/web/SongFoundSchema';

type NamedSong = { title: string; artist: string; album: string | null };

type SongPreviews = {
  knows: (song: NamedSong) => boolean;
  find: (song: NamedSong) => Promise<number | null>;
  linkOf: (trackId: number) => Promise<string | null>;
  warm: (songs: readonly NamedSong[]) => void;
  lengthOf: (song: NamedSong) => number | null;
};

type SongPreviewsOptions = {
  web: MusicWeb;
  searchWeb?: MusicWeb;
  kept: AnswerKeeper<SongFound | null>;
  now?: () => number;
};

const ResultsSchema = z.object({
  data: z
    .array(
      z.object({
        id: z.number().int().positive(),
        title: z.string().catch(''),
        title_short: z.string().catch(''),
        duration: z.number().nonnegative().nullable().catch(null),
        preview: z.string().catch(''),
        artist: z.object({ name: z.string().catch('') }).catch({ name: '' }),
        album: z.object({ title: z.string().catch('') }).catch({ title: '' }),
      }),
    )
    .catch([]),
  error: z.object({}).passthrough().optional(),
});

const SEARCHED_FOR = 15;

const LINKS_LAST_MS = 5 * 60 * 1000;

const FEATURING = /\s*[([](?:feat\.?|ft\.?|featuring|with)\s[^)\]]*[)\]]/giu;

const BRACKETED = /\s*[([][^)\]]*[)\]]/gu;

const ANOTHER_VERSION =
  /\b(?:remix|mix|live|acoustic|instrumental|karaoke|sped up|slowed|demo|cover|version)\b/iu;

const MOST_LENGTHS_HELD = 20_000;

const titleKey = (title: string): string => webNameKey(title.replace(FEATURING, ''));

const bareTitleKey = (title: string): string => webNameKey(title.replace(BRACKETED, ''));

const isAnotherVersion = (title: string): boolean =>
  (title.match(BRACKETED) ?? []).some((part) => ANOTHER_VERSION.test(part));

const keyOf = (song: NamedSong): string => `${webNameKey(song.artist)}\n${titleKey(song.title)}`;

/**
 * Finds the short preview Deezer has of a song somebody does not have, and its length, by its title
 * and artist, and keeps the answer, the length held to hand for a list of songs to show. A song is
 * searched for on its own, matching its title, without any "featuring" part, and its artist or the
 * first of them, and preferring the record it is on where the list names it. Where no title is the
 * same, one that differs only by a note in brackets, such as the film it is from, is taken, but
 * never one the brackets mark as another version, such as a remix or a live recording. The track is kept by
 * its Deezer id, since Deezer's links to its previews expire; a fresh link is asked for when the
 * preview is played, and held for a few minutes. A list's songs can all be looked for as soon as it
 * is read, before anybody asks after one.
 *
 * @param options - The way out to the web, and a slower one for searching ahead, which must not
 *   hold up the covers on the same page, where the answers are kept, and how to tell the time.
 * @returns A way to find a song's preview, read a fresh link to one, and tell whether a song has
 *   been looked for already.
 */
const createSongPreviews = ({
  web,
  searchWeb = web,
  kept,
  now = () => Date.now(),
}: SongPreviewsOptions): SongPreviews => {
  const lengths = new Map<string, number>();
  const links = rememberFor<string | null>(LINKS_LAST_MS, now);

  const search = async (song: NamedSong, through: MusicWeb): Promise<SongFound | null> => {
    const answer = await through.json(
      `https://api.deezer.com/search/track?q=${encodeURIComponent(`${song.artist} ${song.title}`)}&limit=${SEARCHED_FOR.toString()}`,
    );
    const read = ResultsSchema.safeParse(answer);

    if (answer === null || !read.success || read.data.error !== undefined) {
      throw new Error(`Deezer could not be asked about ${song.title}`);
    }

    const title = titleKey(song.title);
    const bare = bareTitleKey(song.title);
    const artist = webNameKey(song.artist);
    const first = webNameKey(splitArtists([song.artist], 'ampersandsAndCommas')[0] ?? song.artist);
    const byTheArtist = read.data.data.filter(
      (one) =>
        one.preview !== '' &&
        ([artist, first].includes(webNameKey(one.artist.name)) ||
          webNameKey(
            splitArtists([one.artist.name], 'ampersandsAndCommas')[0] ?? one.artist.name,
          ) === first),
    );
    const exactly = byTheArtist.filter(
      (one) => titleKey(one.title) === title || titleKey(one.title_short) === title,
    );
    const matching =
      exactly.length > 0
        ? exactly
        : byTheArtist.filter(
            (one) =>
              !isAnotherVersion(one.title) &&
              (bareTitleKey(one.title) === bare || bareTitleKey(one.title_short) === bare),
          );
    const onTheRecord =
      song.album === null
        ? undefined
        : matching.find((one) => webNameKey(one.album.title) === webNameKey(song.album ?? ''));
    const best = onTheRecord ?? matching[0];

    return best === undefined ? null : { trackId: best.id, seconds: best.duration };
  };

  const findThrough = async (song: NamedSong, through: MusicWeb) => {
    const key = keyOf(song);
    const found = await kept.keep(key, () => search(song, through));

    if (found?.seconds !== null && found?.seconds !== undefined) {
      lengths.delete(key);
      lengths.set(key, found.seconds);

      for (const oldest of lengths.keys()) {
        if (lengths.size <= MOST_LENGTHS_HELD) {
          break;
        }

        lengths.delete(oldest);
      }
    }

    return found?.trackId ?? null;
  };

  return {
    knows: (song) => kept.holds(keyOf(song)),
    find: (song) => findThrough(song, web),
    linkOf: (trackId) =>
      links.get('links', trackId.toString(), () => readDeezerPreviewLink(web, trackId)),
    lengthOf: (song) => lengths.get(keyOf(song)) ?? null,
    warm: (songs) => {
      for (const song of songs) {
        if (!kept.holds(keyOf(song))) {
          void findThrough(song, searchWeb).catch(() => null);
        }
      }
    },
  };
};

export type { NamedSong, SongPreviews };

export { createSongPreviews };
