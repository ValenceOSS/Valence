import type { MusicQuality } from '@ValenceContracts/schemas/ParsedRelease';

const LOSSLESS_QUALITIES: ReadonlySet<MusicQuality> = new Set<MusicQuality>([
  'flac24',
  'flac',
  'alac',
]);

export { LOSSLESS_QUALITIES };
