import { albumNamed } from '@ValenceClient/requests/albumNamed';
import type { CatalogueTitle } from '@ValenceContracts/schemas/CatalogueTitle';

/**
 * Picks which of the catalogue's albums is the one wanted: one with the same title, then one whose
 * title is the same once what is in brackets is set aside, such as a deluxe edition, then whatever
 * the catalogue put first.
 *
 * @param found - What the catalogue found, best first.
 * @param album - The album's title as the mix has it.
 * @returns The album, or nothing where the catalogue found none.
 */
const closestAlbum = (found: readonly CatalogueTitle[], album: string): CatalogueTitle | null =>
  albumNamed(found, album) ?? found[0] ?? null;

export { closestAlbum };
