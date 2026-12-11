import { searchMusic } from '@ValenceClient/music/fetchMusic';
import { sameName } from '@ValenceClient/music/sameName';
import { searchAskable } from '@ValenceClient/requests/fetchAskable';
import type { CatalogueTitle } from '@ValenceContracts/schemas/CatalogueTitle';
import type { MediaRequestKind } from '@ValenceContracts/schemas/MediaRequest';
import type { MusicSearchResult } from '@ValenceContracts/schemas/MusicSearch';

type NamedPlace =
  | { view: { kind: 'artist' | 'album'; id: string } }
  | { ask: { kind: 'artist' | 'album'; id: string } };

type FoundByName = { place: NamedPlace; isArtistInstead: boolean } | null;

type AskedByName =
  | { kind: 'artist'; artist: string }
  | { kind: 'album'; album: string; artist: string };

type Searches = {
  library: (query: string) => Promise<Pick<MusicSearchResult, 'artists' | 'albums'>>;
  catalogue: (query: string, kind: MediaRequestKind) => Promise<CatalogueTitle[]>;
};

const NOTHING: Pick<MusicSearchResult, 'artists' | 'albums'> = { artists: [], albums: [] };

const SEARCHES: Searches = {
  library: (query) => searchMusic(query),
  catalogue: (query, kind) => searchAskable(query, kind),
};

const CREDITED_WITH = /\s*(?:,|&|\bfeat\.?\s|\bft\.?\s|\bx\s|\bwith\s)\s*/iu;

/**
 * The first artist a joint credit names, such as "Sam Fender" of "Sam Fender & Olivia Dean", or
 * the whole name where it only starts like a joint credit, as "X Ambassadors" does.
 *
 * @param artist - The credit.
 * @returns Its first artist.
 */
const firstCredited = (artist: string): string => {
  const first = artist.split(CREDITED_WITH)[0]?.trim() ?? '';

  return first === '' ? artist : first;
};

/**
 * Whether a name is the credited artist, or the first of a joint credit.
 *
 * @param name - The name found.
 * @param artist - The artist credited.
 * @returns Whether it is them.
 */
const isCredited = (name: string, artist: string): boolean =>
  sameName(name, artist) || sameName(firstCredited(name), firstCredited(artist));

/**
 * Finds an artist by name: the library's page for them where it has them, or the page for asking
 * for them otherwise, trying the first artist of a joint credit where the whole credit is not
 * found.
 *
 * @param artist - The artist's name, as a list gives it.
 * @param searches - How to search the library and the catalogue.
 * @returns Where they are, or nothing.
 */
const findArtist = async (artist: string, searches: Searches): Promise<NamedPlace | null> => {
  for (const name of new Set([artist, firstCredited(artist)])) {
    const library = await searches.library(name).catch(() => NOTHING);
    const owned = library.artists.find((one) => sameName(one.name, name));

    if (owned !== undefined) {
      return { view: { kind: 'artist', id: owned.id } };
    }

    const found = await searches.catalogue(name, 'artist').catch(() => []);
    const hit = found.find((one) => sameName(one.title, name));

    if (hit !== undefined) {
      return { ask: { kind: 'artist', id: hit.id } };
    }
  }

  return null;
};

/**
 * Finds an artist or an album known only by name, as a playlist of songs from elsewhere names them,
 * only once somebody asks to open it: the library's own page where the library has it, or else
 * the page for asking for it, found in the catalogue by its exact name. An album that cannot be
 * found is answered with its artist instead, saying so.
 *
 * @param asked - The artist, or the album and its artist.
 * @param searches - How to search the library and the catalogue, where not the server's.
 * @returns Where it is, and whether that is its artist in its place, or nothing where neither is.
 */
const findByName = async (
  asked: AskedByName,
  searches: Searches = SEARCHES,
): Promise<FoundByName> => {
  if (asked.kind === 'album') {
    const library = await searches.library(asked.album).catch(() => NOTHING);
    const owned = library.albums.find(
      (one) => sameName(one.title, asked.album) && isCredited(one.artist.name, asked.artist),
    );

    if (owned !== undefined) {
      return { place: { view: { kind: 'album', id: owned.id } }, isArtistInstead: false };
    }

    const found = await searches
      .catalogue(`${asked.artist} ${asked.album}`, 'album')
      .catch(() => []);
    const hit = found.find(
      (one) =>
        sameName(one.title, asked.album) &&
        one.subtitle !== null &&
        isCredited(one.subtitle, asked.artist),
    );

    if (hit !== undefined) {
      return { place: { ask: { kind: 'album', id: hit.id } }, isArtistInstead: false };
    }
  }

  const artist = await findArtist(asked.artist, searches);

  return artist === null ? null : { place: artist, isArtistInstead: asked.kind === 'album' };
};

export type { AskedByName, FoundByName, NamedPlace };

export { findByName };
