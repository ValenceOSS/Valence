import type { QueueSource } from '@ValenceClient/music/playQueue';
import type { MixKind } from '@ValenceContracts/schemas/MusicMix';

/**
 * What a mix plays as: a radio, which keeps going with songs like the ones in it, where it is an
 * artist's radio or a station, and a plain list of its songs otherwise; marked as a mix either way,
 * so what was played lately can go back to it.
 *
 * @param mix - The mix.
 * @returns The queue's source.
 */
const sourceOfMix = (mix: { id: string; kind: MixKind; title: string }): QueueSource => ({
  kind: mix.kind === 'radio' || mix.kind === 'station' ? 'radio' : 'tracks',
  id: mix.id,
  name: mix.title,
  isMix: true,
});

export { sourceOfMix };
