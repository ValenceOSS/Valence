import { missingCoverUrl } from "@ValenceServer/music/web/missingCoverUrl";
import { NOBODY_ON_SCREEN } from "@ValenceContracts/schemas/OnScreen";
import type { MusicTrack } from "@ValenceContracts/schemas/Music";
import type { OnScreen } from "@ValenceContracts/schemas/OnScreen";
import type { ImportedSong } from "@ValenceServer/playlists/import/ImportedSong";
import type { Viewer } from "@ValenceServer/visibility/Viewer";
import type { OnScreenStore } from "@ValenceServer/onScreen/createOnScreenStore";

type OnScreenServiceOptions = {
  store: Pick<OnScreenStore, "read">;
  wants: () => Promise<{ faces: boolean; songs: boolean }>;
  findSongs: (viewer: Viewer, songs: readonly ImportedSong[]) => Promise<(string | null)[]>;
  listTracks: (viewer: Viewer, ids: readonly string[]) => Promise<MusicTrack[]>;
};

type OnScreenService = {
  read: (viewer: Viewer, mediaId: string) => Promise<OnScreen>;
};

/**
 * Says who is on screen and which songs are playing through a title, as the viewer asking may see
 * it: a song leads to the music library only where they can hear it there. Turning either off hides
 * what was found without throwing it away.
 *
 * @param options - Where what was found is kept, which of the two are turned on, and how a song is
 *   found in the music library.
 * @returns The service.
 */
const createOnScreenService = ({
  store,
  wants,
  findSongs,
  listTracks,
}: OnScreenServiceOptions): OnScreenService => ({
  read: async (viewer, mediaId) => {
    const wanted = await wants();
    const held = wanted.faces || wanted.songs ? await store.read(mediaId) : null;

    if (held === null) {
      return NOBODY_ON_SCREEN;
    }

    const appearances = new Map(
      (wanted.faces ? held.faces : []).map((one) => [one.personId, one.appearances]),
    );
    const people = held.cast.flatMap((member) => {
      const { personId } = member;
      const seen = personId === null ? undefined : appearances.get(personId);

      if (personId === null || seen === undefined) {
        return [];
      }

      appearances.delete(personId);

      return [{ ...member, personId, appearances: seen }];
    });
    const songs = wanted.songs ? held.songs : [];
    const ids = songs.length === 0 ? [] : await findSongs(viewer, songs);
    const known = ids.filter((id) => id !== null);
    const tracks = new Map(
      (known.length === 0 ? [] : await listTracks(viewer, [...new Set(known)])).map((track) => [
        track.id,
        track,
      ]),
    );

    return {
      people,
      songs: songs.map(({ title, artist, startSeconds, endSeconds }, at) => ({
        title,
        artist,
        startSeconds,
        endSeconds,
        coverUrl: missingCoverUrl({ releaseId: null, title, artist }),
        track: tracks.get(ids[at] ?? "") ?? null,
      })),
    };
  },
});

export type { OnScreenService };

export { createOnScreenService };
