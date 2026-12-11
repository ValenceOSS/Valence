import type { MixKind } from '@ValenceContracts/schemas/MusicMix';

const MADE_FOR_THEM: readonly MixKind[] = [
  'daily',
  'blend',
  'newToYou',
  'genreDiscovery',
  'deepCuts',
  'newReleases',
  'throwback',
  'mood',
  'onRepeat',
  'rediscover',
];

const TOP_KINDS: readonly MixKind[] = ['bestOf', 'genre', 'decade', 'unplayed'];

/**
 * Today's mixes sorted onto the shelves every client draws them on: those made for this profile, in
 * the order they matter most; the mixes of its own library, of the artists it plays most, the
 * genres and decades it has plenty of, and what it has not played; and the stations built around
 * the artists it plays.
 *
 * @param mixes - Today's mixes.
 * @returns The mixes, a shelf each.
 */
const mixShelvesOf = <Mix extends { kind: MixKind }>(
  mixes: readonly Mix[],
): { madeFor: Mix[]; top: Mix[]; stations: Mix[] } => ({
  madeFor: mixes
    .filter((mix) => MADE_FOR_THEM.includes(mix.kind))
    .sort((one, other) => MADE_FOR_THEM.indexOf(one.kind) - MADE_FOR_THEM.indexOf(other.kind)),
  top: mixes.filter((mix) => TOP_KINDS.includes(mix.kind)),
  stations: mixes.filter((mix) => mix.kind === 'radio' || mix.kind === 'station'),
});

export { mixShelvesOf };
