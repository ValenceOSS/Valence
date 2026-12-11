import { readFromServer } from '@ValenceClient/query/readFromServer';
import { MIX_KINDS, MusicMixListSchema, MusicMixSchema } from '@ValenceContracts/schemas/MusicMix';
import type { MusicMix, MusicMixSummary } from '@ValenceContracts/schemas/MusicMix';

const KINDS = `kinds=${MIX_KINDS.join(',')}`;

/**
 * Reads the mixes Valence has made for this profile today.
 *
 * @returns The mixes, the personal ones first.
 */
const fetchMixes = async (): Promise<MusicMixSummary[]> =>
  (await readFromServer(`/api/music/mixes?${KINDS}`, MusicMixListSchema)).mixes;

/**
 * Reads one of today's mixes, with its songs.
 *
 * @param mixId - Which mix.
 * @returns The mix.
 */
const fetchMix = (mixId: string): Promise<MusicMix> =>
  readFromServer(`/api/music/mixes/${encodeURIComponent(mixId)}?${KINDS}`, MusicMixSchema);

export { fetchMix, fetchMixes };
