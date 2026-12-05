import { z } from 'zod';
import type { MusicWeb } from '@ValenceServer/music/web/createMusicWeb';

const LISTED = 100;

const ListSchema = z.object({
  playlists: z
    .array(
      z
        .object({ playlist: z.object({ identifier: z.string(), title: z.string() }) })
        .nullable()
        .catch(null),
    )
    .catch([]),
});

type ListenBrainzPlaylist = { id: string; title: string; isMadeForYou: boolean };

/**
 * Lists a ListenBrainz user's public playlists: those they made, and those ListenBrainz made for
 * them, such as their weekly jams.
 *
 * @param web - The way out to the web.
 * @param user - Their ListenBrainz name.
 * @returns The playlists, theirs first.
 */
const readListenBrainzPlaylists = async (
  web: MusicWeb,
  user: string,
): Promise<ListenBrainzPlaylist[]> => {
  const read = async (path: string, isMadeForYou: boolean) => {
    const answer = ListSchema.safeParse(
      await web.json(
        `https://api.listenbrainz.org/1/user/${encodeURIComponent(user)}/${path}?count=${LISTED.toString()}`,
      ),
    );

    return answer.success
      ? answer.data.playlists.flatMap((one) => {
          const id = one?.playlist.identifier.split('/').filter(Boolean).at(-1);

          return one === null || id === undefined
            ? []
            : [{ id, title: one.playlist.title, isMadeForYou }];
        })
      : [];
  };

  const [made, madeFor] = await Promise.all([
    read('playlists', false),
    read('playlists/createdfor', true),
  ]);

  return [...made, ...madeFor];
};

export type { ListenBrainzPlaylist };

export { readListenBrainzPlaylists };
