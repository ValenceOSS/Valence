import { cn } from "@ValenceLabs/core/functions/cn";
import { TILE_CORNERS } from "@ValenceScreens/components/FaceCircle/TILE_CORNERS";
import type { FaceTileRingProps } from "@ValenceScreens/components/FaceTileRing/FaceTileRing.types";

/**
 * Holds a face in a faint band, as the account menu's tiles do, the band turning solid and the face
 * growing on the face somebody is pointing at.
 *
 * @param children - The face.
 * @param isLit - Whether this is the face being pointed at.
 * @param className - The caller's own sizing.
 */
const FaceTileRing = ({ children, isLit = false, className }: FaceTileRingProps) => (
  <span
    data-slot="face-tile-ring"
    data-lit={isLit || undefined}
    className={cn(
      "block p-[7%] transition-[scale,background-color] duration-200 ease-[var(--ease-out)] still:transition-none motion-reduce:transition-none",
      isLit ? "scale-115 bg-on-scrim" : "bg-on-scrim/15",
      TILE_CORNERS,
      className,
    )}
  >
    {children}
  </span>
);

FaceTileRing.displayName = "FaceTileRing";

export { FaceTileRing };
