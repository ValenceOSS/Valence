import type { MixKind } from '@ValenceContracts/schemas/MusicMix';

const STAND_INS: Partial<Record<MixKind, MixKind>> = {
  bestOf: 'genre',
  unplayed: 'genre',
};

/**
 * A mix as an app can show it: as it is where the app knows its kind, or, where it does not and the
 * mix is a plain list from the library, as the kind of mix the app shelves and plays it like.
 *
 * @param mix - The mix.
 * @param shown - The kinds of mix the app can show.
 * @returns The mix to send it, or `null` where the app has no way to show it.
 */
const mixAsShown = <Mix extends { kind: MixKind }>(
  mix: Mix,
  shown: ReadonlySet<MixKind>,
): Mix | null => {
  if (shown.has(mix.kind)) {
    return mix;
  }

  const standIn = STAND_INS[mix.kind];

  return standIn !== undefined && shown.has(standIn) ? { ...mix, kind: standIn } : null;
};

export { mixAsShown };
