import type { ArtistSeparators } from '@ValenceContracts/schemas/ArtistSeparators';

const FEATURING = /\s+[([]?(?:feat\.?|ft\.?|featuring|with)\s+/i;

const LONGEST_ARTIST = 300;

const LISTED = /\s*(?:;|\s\/\s)\s*/;

const MORE: Record<ArtistSeparators, RegExp | null> = {
  listed: null,
  ampersands: /\s+&\s+/,
  ampersandsAndCommas: /\s+&\s+|\s*,\s+/,
};

/**
 * Reads every artist a track credits out of what its tags say.
 *
 * A tag holding several artists is usually either several values, or one value listing them with
 * semicolons or slashes, or naming a guest after "feat." — all are read as separate artists, so a
 * guest verse links to the guest. An ampersand or a comma is split on only where the library says
 * so, because "Simon & Garfunkel" is one act and nothing in the tag says which reading was meant.
 *
 * @param tagged - Every artist value the tags held.
 * @param splitsOn - What else the library reads as between two artists.
 * @returns The artists, each named once, in the order they were credited.
 */
const splitArtists = (
  tagged: readonly string[],
  splitsOn: ArtistSeparators = 'listed',
): string[] => {
  const more = MORE[splitsOn];
  const named = tagged
    .map((value) => value.slice(0, LONGEST_ARTIST).replace(/\s+/g, ' '))
    .flatMap((value) => value.split(LISTED))
    .flatMap((value) => value.split(FEATURING))
    .flatMap((value) => (more === null ? [value] : value.split(more)))
    .map((value) => value.replace(/^[([]|[)\]]$/g, '').trim())
    .filter((value) => value !== '');

  return named.filter(
    (value, at) => named.findIndex((other) => other.toLowerCase() === value.toLowerCase()) === at,
  );
};

export { splitArtists };
