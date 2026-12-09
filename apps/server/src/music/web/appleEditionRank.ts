import type { ReleaseType } from '@ValenceContracts/schemas/MediaRequest';

type AppleMark = 'album' | 'single' | 'ep';

/**
 * How Apple has marked an edition, from the end of its name.
 *
 * @param name - What Apple calls it.
 * @returns A single's or an EP's mark, or an album's where it has none.
 */
const markedAs = (name: string): AppleMark =>
  /\s+-\s+Single\s*$/i.test(name) ? 'single' : /\s+-\s+EP\s*$/i.test(name) ? 'ep' : 'album';

/**
 * How well an edition Apple lists fits a release of the type MusicBrainz gives it, lowest best:
 * marked the same way first, then a single taken for an EP or an EP for a single, since Apple
 * calls a single of four songs or more an EP, and anything else last. Every edition fits equally
 * where the type is not known.
 *
 * @param name - What Apple calls the edition.
 * @param type - The release's type, where known.
 * @returns The rank.
 */
const appleEditionRank = (name: string, type: ReleaseType | null | undefined): number => {
  if (type === undefined || type === null) {
    return 0;
  }

  const wanted: AppleMark = type === 'single' ? 'single' : type === 'ep' ? 'ep' : 'album';
  const marked = markedAs(name);

  return marked === wanted ? 0 : wanted !== 'album' && marked !== 'album' ? 1 : 2;
};

export { appleEditionRank };
