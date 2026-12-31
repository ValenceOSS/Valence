import type { XtreamCategory } from "@ValenceContracts/schemas/LiveTv";
import type { XtreamLineup } from "@ValenceServer/live/readXtreamLineup";

/**
 * An Xtream provider's live categories in its order, each with how many of its channels are in it
 * and whether any of them is for adults, so an admin can see what ticking one brings in.
 *
 * @param lineup - The provider's categories and channels.
 * @returns The categories.
 */
const xtreamCategoriesOf = (lineup: XtreamLineup): XtreamCategory[] => {
  const counts = new Map<string, number>();
  const adult = new Set<string>();

  for (const stream of lineup.streams) {
    if (stream.categoryId !== null) {
      counts.set(stream.categoryId, (counts.get(stream.categoryId) ?? 0) + 1);

      if (stream.isAdult) {
        adult.add(stream.categoryId);
      }
    }
  }

  return lineup.categories.map((category) => ({
    id: category.id,
    name: category.name,
    channelCount: counts.get(category.id) ?? 0,
    isAdult: adult.has(category.id),
  }));
};

export { xtreamCategoriesOf };
