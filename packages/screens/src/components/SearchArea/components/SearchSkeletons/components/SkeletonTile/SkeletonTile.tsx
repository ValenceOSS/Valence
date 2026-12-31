import { Skeleton } from "@ValenceLabs/core/components/Skeleton/Skeleton";
import { cn } from "@ValenceLabs/core/functions/cn";
import type { SkeletonTileProps } from "@ValenceScreens/components/SearchArea/components/SearchSkeletons/components/SkeletonTile/SkeletonTile.types";

/**
 * One result still on its way: its cover, and the two lines of caption beneath it.
 *
 * @param cover - The size and shape of the cover, as classes.
 * @param isRound - Whether the cover is a circle, as a person's or an artist's is.
 */
const SkeletonTile = ({ cover, isRound = false }: SkeletonTileProps) => (
  <div className={cn("flex shrink-0 flex-col gap-2", isRound ? "items-center" : "")}>
    <Skeleton shape={isRound ? "round" : "card"} className={cover} />
    <Skeleton shape="text" className={cn("h-3.5", isRound ? "w-20" : "w-3/4")} />
    <Skeleton shape="text" className={cn("h-3", isRound ? "w-12" : "w-1/3")} />
  </div>
);

SkeletonTile.displayName = "SkeletonTile";

export { SkeletonTile };
