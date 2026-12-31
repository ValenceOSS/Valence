import { MusicShelf } from "@ValenceScreens/components/MusicShelf/MusicShelf";
import { StationTile } from "@ValenceScreens/components/StationTile/StationTile";
import type { StationShelfProps } from "@ValenceScreens/components/StationShelf/StationShelf.types";

/**
 * A row of radio stations, or a grid of them, drawn as the rest of the audio section draws its
 * rows. Nothing is drawn where there are no stations.
 *
 * @param about - One line under the heading saying what the shelf holds and why.
 * @param heading - What the stations are.
 * @param stations - The stations.
 * @param layout - A row to page through, or a grid.
 * @param action - Anything to do with all of them, beside the heading.
 */
const StationShelf = ({ heading, about, stations, layout = "rail", action }: StationShelfProps) =>
  stations.length === 0 ? null : (
    <MusicShelf
      heading={heading}
      about={about}
      layout={layout}
      {...(action === undefined ? {} : { action })}
      tiles={stations.map((station) => ({
        key: station.key,
        tile: <StationTile station={station} />,
      }))}
    />
  );

StationShelf.displayName = "StationShelf";

export { StationShelf };
