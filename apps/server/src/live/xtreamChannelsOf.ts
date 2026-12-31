import { xtreamStreamAddressOf } from "@ValenceServer/live/xtreamStreamAddressOf";
import type { XtreamLogin, XtreamStreamFormat } from "@ValenceContracts/schemas/LiveTv";
import type { ParsedChannel } from "@ValenceServer/live/ParsedChannel";
import type { XtreamLineup } from "@ValenceServer/live/readXtreamLineup";

/**
 * An Xtream provider's live channels as Valence's: those in the chosen categories, or all of them
 * where none were chosen, in the provider's order, each stream once though a provider may list it
 * under several categories, numbered as it numbers them and grouped by its
 * categories, with its logos and guide ids, whether each is for adults and how long it keeps to catch
 * up on, each played from the provider in the format the source asks for, as the user agent it
 * names where it names one.
 *
 * @param lineup - The provider's categories and channels.
 * @param chosen - The ids of the categories to keep, or nothing to keep every channel.
 * @param login - The server and the account.
 * @param asking - The user agent to ask as, and which format to ask for.
 * @returns The channels.
 */
const xtreamChannelsOf = (
  lineup: XtreamLineup,
  chosen: readonly string[] | null,
  login: XtreamLogin,
  asking: { userAgent: string | null; streamFormat: XtreamStreamFormat } = {
    userAgent: null,
    streamFormat: "ts",
  },
): ParsedChannel[] => {
  const names = new Map(lineup.categories.map((category) => [category.id, category.name]));
  const kept = chosen === null ? null : new Set(chosen);

  const seen = new Set<string>();

  return lineup.streams
    .filter(
      (stream) => kept === null || (stream.categoryId !== null && kept.has(stream.categoryId)),
    )
    .filter((stream) => {
      const isNew = !seen.has(stream.id);

      seen.add(stream.id);

      return isNew;
    })
    .map((stream) => ({
      number: stream.number,
      name: stream.name,
      group: stream.categoryId === null ? null : (names.get(stream.categoryId) ?? null),
      logoUrl: stream.logoUrl,
      guideId: stream.guideId,
      streamUrl: xtreamStreamAddressOf(login, stream.id, asking.streamFormat),
      userAgent: asking.userAgent,
      referrer: null,
      isAdult: stream.isAdult,
      archiveDays: stream.archiveDays,
    }));
};

export { xtreamChannelsOf };
