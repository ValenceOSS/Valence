import type { CatalogueTitle } from '@ValenceContracts/schemas/CatalogueTitle';

const plain = (title: string): string =>
  title
    .toLowerCase()
    .replace(/\s*[([].*?[)\]]\s*/gu, ' ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

/**
 * Picks which of the catalogue's albums is the one wanted: one with the same title, then one whose
 * title is the same once what is in brackets is set aside, such as a deluxe edition, then whatever
 * the catalogue put first.
 *
 * @param found - What the catalogue found, best first.
 * @param album - The album's title as the mix has it.
 * @returns The album, or nothing where the catalogue found none.
 */
const closestAlbum = (found: readonly CatalogueTitle[], album: string): CatalogueTitle | null => {
  const wanted = album.trim().toLowerCase();
  const wantedPlain = plain(album);

  return (
    found.find((one) => one.title.trim().toLowerCase() === wanted) ??
    found.find((one) => plain(one.title) === wantedPlain) ??
    found[0] ??
    null
  );
};

export { closestAlbum };
