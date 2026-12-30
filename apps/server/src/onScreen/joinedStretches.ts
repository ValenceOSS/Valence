import type { Stretch } from '@ValenceContracts/schemas/OnScreen';

/**
 * Joins stretches of a film that touch, or are close enough together to be one.
 *
 * @param stretches - The stretches, in any order.
 * @param apartSeconds - The longest gap two stretches may have between them and still be one.
 * @returns The joined stretches, in order.
 */
const joinedStretches = (stretches: readonly Stretch[], apartSeconds: number): Stretch[] => {
  const joined: Stretch[] = [];

  for (const next of stretches.toSorted((one, other) => one.startSeconds - other.startSeconds)) {
    const last = joined.at(-1);

    if (last !== undefined && next.startSeconds - last.endSeconds <= apartSeconds) {
      last.endSeconds = Math.max(last.endSeconds, next.endSeconds);
    } else {
      joined.push({ startSeconds: next.startSeconds, endSeconds: next.endSeconds });
    }
  }

  return joined;
};

export { joinedStretches };
