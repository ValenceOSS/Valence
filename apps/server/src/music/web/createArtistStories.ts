import { describeArtistForRequest } from "@ValenceServer/requests/musicBrainz/describeArtistForRequest";
import { releaseGroupCoverUrl } from "@ValenceServer/requests/musicBrainz/releaseGroupCoverUrl";
import { nameKey } from "@ValenceServer/music/nameKey";
import { findArtistBio } from "@ValenceServer/music/web/findArtistBio";
import { findArtistOnMusicBrainz } from "@ValenceServer/music/web/findArtistOnMusicBrainz";
import { tidyAlbumTitle } from "@ValenceServer/music/web/tidyAlbumTitle";
import type { ArtistStory } from "@ValenceContracts/schemas/ArtistStory";
import type { CatalogueAlbum } from "@ValenceContracts/schemas/MediaRequest";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";
import { createAnswerKeeper } from "@ValenceServer/sources/createAnswerKeeper";

const LASTS_MS = 24 * 60 * 60 * 1000;

const PAGES_READ = 2;

const WANTED_TYPES = new Set(["album", "ep"]);

type Known = {
  bio: string | null;
  sourceUrl: string | null;
  albums: CatalogueAlbum[];
};

type ArtistStories = {
  about: (
    artist: { name: string; musicBrainzId?: string | null },
    have: readonly string[],
  ) => Promise<ArtistStory>;
  knows: (artist: { name: string }) => boolean;
};

type StorySources = {
  findArtist?: (name: string) => Promise<string | null>;
  readAlbums?: (musicBrainzId: string) => Promise<readonly CatalogueAlbum[] | null>;
  readBio?: (musicBrainzId: string) => Promise<{ bio: string; sourceUrl: string | null } | null>;
};

/**
 * An album title reduced to what the library and MusicBrainz agree on.
 *
 * @param title - The title.
 * @returns What it is matched on.
 */
const matchable = (title: string): string => nameKey(tidyAlbumTitle(title));

/**
 * What can be said about an artist beyond the songs of theirs in the library: a few sentences about
 * them, and the albums and EPs of theirs the library does not have yet, each of which can be asked
 * for.
 *
 * The artist is found on MusicBrainz by name, unless the library already knows them there; the
 * sentences come from the Wikipedia article it links them to, and their records from MusicBrainz.
 * Nothing needs a key. What is found about an artist is kept for a day, under their MusicBrainz id
 * where it is known and their name otherwise, so another artist of the same name never stands in
 * for them, and asking twice at once asks once, since MusicBrainz answers one question a
 * second and a page somebody is waiting on is the worst place to spend them. What was found while
 * either site was failing is not kept, so the next look asks again.
 *
 * @param web - The way out to the web.
 * @param sources - How to find an artist on MusicBrainz, read their records and read their
 *   sentences, where the page showing them or a reading ahead finds and reads them too, so each is
 *   asked for only once.
 * @returns A way to read what can be said about an artist.
 */
const createArtistStories = (
  web: MusicWeb,
  {
    findArtist = async (name) => findArtistOnMusicBrainz(web, name),
    readAlbums = async (musicBrainzId) =>
      (await describeArtistForRequest(web, musicBrainzId, PAGES_READ))?.albums ?? null,
    readBio = async (musicBrainzId) => findArtistBio(web, musicBrainzId),
  }: StorySources = {},
): ArtistStories => {
  const kept = createAnswerKeeper<Known>(LASTS_MS);

  const read = async (name: string, knownId: string | null): Promise<Known> => {
    const musicBrainzId = knownId ?? (await findArtist(name));

    if (musicBrainzId === null) {
      return { bio: null, sourceUrl: null, albums: [] };
    }

    const [albums, told] = await Promise.all([readAlbums(musicBrainzId), readBio(musicBrainzId)]);

    return {
      bio: told?.bio ?? null,
      sourceUrl: told?.sourceUrl ?? null,
      albums: (albums ?? []).filter((album) => album.type !== null && WANTED_TYPES.has(album.type)),
    };
  };

  return {
    about: async (artist, have) => {
      const knownId = artist.musicBrainzId ?? null;
      const known = await kept.keep(knownId === null ? nameKey(artist.name) : `id:${knownId}`, () =>
        read(artist.name, knownId),
      );
      const owned = new Set(have.map(matchable));

      return {
        bio: known.bio,
        sourceUrl: known.sourceUrl,
        missing: known.albums
          .filter((album) => !owned.has(matchable(album.title)))
          .toSorted((left, right) =>
            (right.firstReleased ?? "").localeCompare(left.firstReleased ?? ""),
          )
          .map((album) => ({
            releaseGroupId: album.id,
            title: album.title,
            type: album.type,
            year: album.firstReleased === null ? null : Number(album.firstReleased.slice(0, 4)),
            coverUrl: releaseGroupCoverUrl(album.id, {
              title: album.title,
              artist: artist.name,
              type: album.type,
            }),
          })),
      };
    },

    knows: (artist) => kept.holds(nameKey(artist.name)),
  };
};

export type { ArtistStories };

export { createArtistStories };
