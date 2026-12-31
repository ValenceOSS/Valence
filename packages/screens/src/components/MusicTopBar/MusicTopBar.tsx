import { MUSIC_LANES } from "@ValenceScreens/music/musicLanes";
import { cn } from "@ValenceLabs/core/functions/cn";
import type { MusicTopBarProps } from "@ValenceScreens/components/MusicTopBar/MusicTopBar.types";

/**
 * The bar across the top of a page of the music section that holds what finds, narrows and orders
 * what the page shows, on one row, on the page's own ground and staying in view as the page scrolls.
 *
 * @param children - The search and the choices, from the start of the row, where there are any.
 * @param end - What acts on the whole page, at the end of the row.
 * @param count - How much the page shows, said quietly before the end where there is room.
 */
const MusicTopBar = ({ children, end, count }: MusicTopBarProps) => (
  <header
    className={cn(
      "sticky top-0 z-20 flex flex-wrap items-center gap-2 border-b border-line bg-panel/85 py-3 backdrop-blur-xl",
      MUSIC_LANES.tracks,
    )}
  >
    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">{children}</div>
    {end === undefined && count === undefined ? null : (
      <div className="flex shrink-0 items-center gap-2">
        {count === undefined ? null : (
          <span className="hidden text-xs text-muted tabular-nums lg:inline">{count}</span>
        )}
        {end}
      </div>
    )}
  </header>
);

MusicTopBar.displayName = "MusicTopBar";

export { MusicTopBar };
