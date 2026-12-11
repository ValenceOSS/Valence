import { reduceTitle } from '@ValenceCore/releases/reduceTitle';
import type { CatalogueTitle } from '@ValenceContracts/schemas/CatalogueTitle';

/**
 * The albums a catalogue search found that are credited to the artist asked about, alone or beside
 * others, since a search by artist and album also finds other artists' albums that share a word.
 *
 * @param albums - The albums the search found.
 * @param artist - Whose albums are wanted.
 * @returns The albums credited to them, in the order found.
 */
const albumsByTheArtist = (albums: readonly CatalogueTitle[], artist: string): CatalogueTitle[] => {
  const wanted = ` ${reduceTitle(artist)} `;

  return albums.filter(
    (album) => album.subtitle !== null && ` ${reduceTitle(album.subtitle)} `.includes(wanted),
  );
};

export { albumsByTheArtist };
