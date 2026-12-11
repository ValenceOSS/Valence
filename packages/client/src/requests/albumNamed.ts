import { reduceTitle } from '@ValenceCore/releases/reduceTitle';
import type { CatalogueTitle } from '@ValenceContracts/schemas/CatalogueTitle';

const BRACKETED = /\s*[([][^()[\]]*[)\]]\s*/gu;

/**
 * The album found that is the one named: the first with the same title however it is written, or
 * else the first that is the same once what either has in brackets, such as an edition, is set
 * aside.
 *
 * @param found - The albums found, in the order found.
 * @param album - The album's name.
 * @returns The album named, or null where none is.
 */
const albumNamed = (found: readonly CatalogueTitle[], album: string): CatalogueTitle | null => {
  const wanted = reduceTitle(album);
  const wantedBare = reduceTitle(album.replace(BRACKETED, ' '));

  return (
    found.find((one) => reduceTitle(one.title) === wanted) ??
    found.find((one) => reduceTitle(one.title.replace(BRACKETED, ' ')) === wantedBare) ??
    null
  );
};

export { albumNamed };
