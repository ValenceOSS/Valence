import { z } from 'zod';
import { splitArtists } from '@ValenceServer/music/splitArtists';
import { appleNameKey } from '@ValenceServer/music/web/appleNameKey';
import { isApplePreview } from '@ValenceServer/music/web/isApplePreview';
import type { AnswerKeeper } from '@ValenceServer/sources/createAnswerKeeper';
import type { AppleSong, AppleTold } from '@ValenceServer/music/web/apple/createAppleTold';
import type { MusicWeb } from '@ValenceServer/music/web/createMusicWeb';

type NamedSong = { title: string; artist: string; album: string | null };

type SongPreviews = {
  knows: (song: NamedSong) => boolean;
  find: (song: NamedSong) => Promise<string | null>;
  warm: (songs: readonly NamedSong[]) => void;
};

type SongPreviewsOptions = {
  web: MusicWeb;
  searchWeb?: MusicWeb;
  told: Pick<AppleTold, 'songOf'>;
  kept: AnswerKeeper<string | null>;
  gatheredForMs?: number;
};

const ResultsSchema = z.object({
  results: z
    .array(
      z.object({
        trackId: z.number().optional().catch(undefined),
        trackName: z.string().catch(''),
        artistName: z.string().catch(''),
        collectionName: z.string().nullable().catch(null),
        previewUrl: z.string().nullable().catch(null),
      }),
    )
    .catch([]),
});

const MOST_IDS_ASKED = 150;

const SEARCHED_FOR = 15;

const FEATURING = /\s*[([](?:feat\.?|ft\.?|featuring|with)\s[^)\]]*[)\]]/giu;

const MARKED = / - (?:Single|EP)$/u;

const titleKey = (title: string): string => appleNameKey(title.replace(FEATURING, ''));

const keyOf = (song: NamedSong): string => `${appleNameKey(song.artist)}\n${titleKey(song.title)}`;

/**
 * Reads Apple's answer to a lookup or a search, refusing where Apple could not be asked, so a
 * passing fault is asked again rather than kept as a song with no preview.
 *
 * @param web - The way out to the web.
 * @param address - What to ask Apple.
 * @returns Apple's results.
 */
const askApple = async (web: MusicWeb, address: string) => {
  const answer = await web.json(address);

  if (answer === null) {
    throw new Error(`Apple did not answer ${address}`);
  }

  return ResultsSchema.parse(answer).results;
};

/**
 * Finds the short preview Apple Music has of a song somebody does not have, by its title and
 * artist, and keeps the answer. A song an Apple playlist or chart named is looked up by its Apple id
 * together with every other one asked after at the same moment, in one lookup for each store they
 * are in, so a whole chart costs Apple a single question; any other is searched for on its own,
 * matching its title, without any "featuring" part, and its artist or the first of them, and
 * preferring the record it is on where the list names it. A list read from Apple can have every
 * song it named looked up at once as it is read, before anybody asks after one, since asks
 * arriving a few at a time would otherwise each make a lookup of their own.
 *
 * @param options - The way out to the web, and a slower one for searching, since a search is made
 *   for every song and must not hold up the covers on the same page, the Apple ids learned from
 *   Apple's own lists, where the answers are kept, and how long to gather songs to look up together.
 * @returns A way to find a song's preview, and to tell whether it has been found already.
 */
const createSongPreviews = ({
  web,
  searchWeb = web,
  told,
  kept,
  gatheredForMs = 50,
}: SongPreviewsOptions): SongPreviews => {
  const gathered = new Map<string, Map<string, ((preview: string | null) => void)[]>>();
  let sending: ReturnType<typeof setTimeout> | null = null;

  const send = () => {
    sending = null;

    const stores = [...gathered];

    gathered.clear();

    for (const [store, waiting] of stores) {
      const ids = [...waiting.keys()];

      for (let at = 0; at < ids.length; at += MOST_IDS_ASKED) {
        const asked = ids.slice(at, at + MOST_IDS_ASKED);
        const tell = (previewOf: (id: string) => string | null) => {
          for (const id of asked) {
            waiting.get(id)?.forEach((told) => {
              told(previewOf(id));
            });
          }
        };

        void askApple(
          web,
          `https://itunes.apple.com/lookup?id=${asked.join(',')}&country=${store}`,
        ).then(
          (results) => {
            const previews = new Map(
              results.flatMap((one) =>
                one.trackId === undefined || one.previewUrl === null
                  ? []
                  : [[one.trackId.toString(), one.previewUrl] as const],
              ),
            );

            tell((id) => previews.get(id) ?? null);
          },
          () => {
            tell(() => null);
          },
        );
      }
    }
  };

  const lookUp = (song: AppleSong) =>
    new Promise<string | null>((resolve) => {
      const waiting = gathered.get(song.store) ?? new Map<string, ((p: string | null) => void)[]>();

      gathered.set(song.store, waiting);
      waiting.set(song.id, [...(waiting.get(song.id) ?? []), resolve]);
      sending ??= setTimeout(send, gatheredForMs);
    });

  const search = async (song: NamedSong): Promise<string | null> => {
    const results = await askApple(
      searchWeb,
      `https://itunes.apple.com/search?term=${encodeURIComponent(`${song.artist} ${song.title}`)}&entity=song&limit=${SEARCHED_FOR.toString()}`,
    );
    const title = titleKey(song.title);
    const artist = appleNameKey(song.artist);
    const first = appleNameKey(
      splitArtists([song.artist], 'ampersandsAndCommas')[0] ?? song.artist,
    );
    const matching = results.filter(
      (one) =>
        one.previewUrl !== null &&
        titleKey(one.trackName) === title &&
        (appleNameKey(one.artistName) === artist || appleNameKey(one.artistName).startsWith(first)),
    );
    const onTheRecord =
      song.album === null
        ? undefined
        : matching.find(
            (one) =>
              appleNameKey((one.collectionName ?? '').replace(MARKED, '')) ===
              appleNameKey(song.album ?? ''),
          );

    return (onTheRecord ?? matching[0])?.previewUrl ?? null;
  };

  const find = (song: NamedSong) =>
    kept.keep(keyOf(song), async () => {
      const known = told.songOf(song);
      const found = (known === null ? null : await lookUp(known)) ?? (await search(song));

      return found !== null && isApplePreview(found) ? found : null;
    });

  return {
    knows: (song) => kept.holds(keyOf(song)),
    find,
    warm: (songs) => {
      for (const song of songs) {
        if (told.songOf(song) !== null && !kept.holds(keyOf(song))) {
          void find(song).catch(() => null);
        }
      }
    },
  };
};

export type { NamedSong, SongPreviews };

export { createSongPreviews };
