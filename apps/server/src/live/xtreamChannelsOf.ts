import { xtreamStreamAddressOf } from './xtreamStreamAddressOf';
import type { XtreamLogin } from '@ValenceContracts/schemas/LiveTv';
import type { ParsedChannel } from './ParsedChannel';
import type { XtreamLineup } from './readXtreamLineup';

/**
 * An Xtream provider's live channels as Valence's: those in the chosen categories, or all of them
 * where none were chosen, in the provider's order, numbered as it numbers them and grouped by its
 * categories, with its logos and guide ids, whether each is for adults and how long it keeps to catch
 * up on, each played as MPEG-TS from the provider.
 *
 * @param lineup - The provider's categories and channels.
 * @param chosen - The ids of the categories to keep, or nothing to keep every channel.
 * @param login - The server and the account.
 * @returns The channels.
 */
const xtreamChannelsOf = (
  lineup: XtreamLineup,
  chosen: readonly string[] | null,
  login: XtreamLogin,
): ParsedChannel[] => {
  const names = new Map(lineup.categories.map((category) => [category.id, category.name]));
  const kept = chosen === null ? null : new Set(chosen);

  return lineup.streams
    .filter(
      (stream) => kept === null || (stream.categoryId !== null && kept.has(stream.categoryId)),
    )
    .map((stream) => ({
      number: stream.number,
      name: stream.name,
      group: stream.categoryId === null ? null : (names.get(stream.categoryId) ?? null),
      logoUrl: stream.logoUrl,
      guideId: stream.guideId,
      streamUrl: xtreamStreamAddressOf(login, stream.id),
      userAgent: null,
      referrer: null,
      isAdult: stream.isAdult,
      archiveDays: stream.archiveDays,
    }));
};

export { xtreamChannelsOf };
