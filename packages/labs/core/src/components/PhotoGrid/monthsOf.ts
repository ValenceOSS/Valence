import type { TickRailSection } from "@ValenceLabs/core/components/TickRail/TickRail.types";
import type { PhotoGroup } from "@ValenceLabs/core/components/PhotoGrid/PhotoGrid.types";

/** One section per month for the rail beside the grid, each saying how many photos it holds. */
const monthsOf = (groups: readonly PhotoGroup[]): TickRailSection[] => {
  const counts = new Map<string, number>();
  for (const group of groups) {
    const id = `${group.month} ${group.year}`;
    counts.set(id, (counts.get(id) ?? 0) + group.photos.length);
  }
  return [...counts].map(([id, count]) => ({
    id,
    title: id,
    detail: `${count.toLocaleString()} ${count === 1 ? "photo" : "photos"}`,
  }));
};

export { monthsOf };
