import { MusicArtwork } from "@ValenceScreens/components/MusicArtwork/MusicArtwork";
import { MusicTile } from "@ValenceScreens/components/MusicTile/MusicTile";
import { MusicShelf } from "@ValenceScreens/components/MusicShelf/MusicShelf";
import { useMusicNavigation } from "@ValenceScreens/music/useMusicNavigation";
import type { PodcastShowShelfProps } from "@ValenceScreens/components/PodcastShowShelf/PodcastShowShelf.types";

/**
 * A row of podcasts, or a grid of them, each its artwork with its name and who makes it, opening
 * the show with its episodes. Nothing is drawn where there are none.
 *
 * @param about - One line under the heading saying what the shelf holds and why.
 * @param heading - What the shows are.
 * @param shows - The shows.
 * @param layout - A row to page through, or a grid.
 * @param action - Anything to do with all of them, beside the heading.
 */
const PodcastShowShelf = ({
  heading,
  about,
  shows,
  layout = "rail",
  action,
}: PodcastShowShelfProps) => {
  const { open } = useMusicNavigation();

  return shows.length === 0 ? null : (
    <MusicShelf
      heading={heading}
      about={about}
      layout={layout}
      {...(action === undefined ? {} : { action })}
      tiles={shows.map((show) => ({
        key: show.key,
        tile: (
          <MusicTile
            title={show.title}
            detail={show.author ?? show.genre ?? ""}
            artwork={<MusicArtwork src={show.artworkUrl} label={show.title} />}
            onOpen={() => {
              open({ kind: "podcast", id: show.key });
            }}
          />
        ),
      }))}
    />
  );
};

PodcastShowShelf.displayName = "PodcastShowShelf";

export { PodcastShowShelf };
