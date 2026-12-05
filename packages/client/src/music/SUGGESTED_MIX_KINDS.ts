import type { MixKind } from '@ValenceContracts/schemas/MusicMix';

const SUGGESTED_MIX_KINDS: ReadonlySet<MixKind> = new Set([
  'newToYou',
  'deepCuts',
  'newReleases',
  'radio',
  'genreDiscovery',
  'throwback',
  'mood',
]);

export { SUGGESTED_MIX_KINDS };
