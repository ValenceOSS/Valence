import { searchMusicCatalogue } from "@ValenceServer/requests/musicBrainz/searchMusicCatalogue";
import type { MusicCatalogueHit } from "@ValenceContracts/schemas/MediaRequest";
import type { ArtistMergingStore } from "@ValenceServer/music/ArtistMergingStore";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";

type ArtistMerges = {
  aliasesOf: (artistId: string) => Promise<string[] | null>;
  merge: (artistId: string, otherIds: readonly string[]) => Promise<boolean>;
  separate: (artistId: string, name: string) => Promise<{ jobId: string | null } | null>;
  search: (query: string) => Promise<MusicCatalogueHit[]>;
  match: (artistId: string, musicbrainzId: string | null) => Promise<{ artistId: string } | null>;
};

/**
 * Lets an administrator say two artists are one, and take it back, or say which MusicBrainz artist
 * one is — which merges it into the artist of the library already known as that one, where there is
 * such an artist.
 *
 * A merge is made at once, since the library already holds everything it moves. Separating a name
 * again has the artist's tracks read again, because only their tags say which of them were credited
 * under that name.
 *
 * @param options - Where artists are kept, the way out to MusicBrainz, and how files are read again.
 * @param options.store - Where artists are kept.
 * @param options.web - The way out to the web, paced as MusicBrainz asks.
 * @param options.readAgain - Has files of a library read again, answering with the job doing it.
 * @returns A way to list the names merged into an artist, merge more, separate one, and match one.
 */
const createArtistMerges = ({
  store,
  web,
  readAgain,
}: {
  store: ArtistMergingStore;
  web: MusicWeb;
  readAgain: (libraryId: string, paths: string[]) => Promise<string | null>;
}): ArtistMerges => ({
  aliasesOf: (artistId) => store.listArtistAliases(artistId),
  merge: (artistId, otherIds) => store.mergeArtists(artistId, otherIds),
  search: (query) => searchMusicCatalogue(web, query, "artist"),
  match: (artistId, musicbrainzId) => store.matchArtist(artistId, musicbrainzId),
  separate: async (artistId, name) => {
    const separated = await store.separateArtistAlias(artistId, name);

    if (separated === null) {
      return null;
    }

    return {
      jobId:
        separated.paths.length === 0 ? null : await readAgain(separated.libraryId, separated.paths),
    };
  },
});

export type { ArtistMerges };

export { createArtistMerges };
