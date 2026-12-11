import { MediaRequestKindSchema } from '@ValenceContracts/schemas/MediaRequest';
import type { MediaRequestKind } from '@ValenceContracts/schemas/MediaRequest';

const MORE = ':more';

const SEASON = /:more:(\d+)$/u;

/**
 * Reads which title an address is asking about, out of what it carries: its kind and the id it
 * was listed under, as `film:438631` or `album:deezer-7`, and whether more of something already in
 * the library is being asked for, as `series:95396:more`, or one season of it, as
 * `series:95396:more:2`.
 *
 * @param asking - What the address carries, or nothing.
 * @returns The title's kind and id, or null where the address names none that could be one.
 */
const readAsking = (
  asking: string | null,
): { kind: MediaRequestKind; id: string; isMore?: true; season?: number } | null => {
  if (asking === null) {
    return null;
  }

  const seasonAt = SEASON.exec(asking);
  const asked = seasonAt === null ? asking : asking.slice(0, seasonAt.index + MORE.length);
  const isMore = asked.endsWith(MORE);
  const named = isMore ? asked.slice(0, -MORE.length) : asked;
  const split = named.indexOf(':');
  const kind = MediaRequestKindSchema.safeParse(named.slice(0, split));
  const id = named.slice(split + 1);

  if (split === -1 || !kind.success || id === '') {
    return null;
  }

  if (!isMore) {
    return { kind: kind.data, id };
  }

  return seasonAt === null
    ? { kind: kind.data, id, isMore }
    : { kind: kind.data, id, isMore, season: Number(seasonAt[1]) };
};

export { readAsking };
