import { Progress } from "@ValenceLabs/core/components/Progress/Progress";
import { MusicArtwork } from "@ValenceScreens/components/MusicArtwork/MusicArtwork";
import { MusicTile } from "@ValenceScreens/components/MusicTile/MusicTile";
import { MusicShelf } from "@ValenceScreens/components/MusicShelf/MusicShelf";
import { usePlayEpisode } from "@ValenceClient/podcasts/usePlayEpisode";
import { describeEpisode } from "@ValenceClient/podcasts/describeEpisode";
import { t } from "@ValenceI18n/t";
import type { PodcastEpisodeShelfProps } from "@ValenceScreens/components/PodcastEpisodeShelf/PodcastEpisodeShelf.types";

/**
 * A row of podcast episodes, each its artwork with its name, its show and how long is left, and how
 * far through it somebody is; pressing one plays it from there. Nothing is drawn where there are
 * none.
 *
 * @param about - One line under the heading saying what the shelf holds and why.
 * @param heading - What the episodes are.
 * @param episodes - The episodes.
 */
const PodcastEpisodeShelf = ({ heading, about, episodes }: PodcastEpisodeShelfProps) => {
  const play = usePlayEpisode();

  return episodes.length === 0 ? null : (
    <MusicShelf
      heading={heading}
      about={about}
      tiles={episodes.map((episode) => ({
        key: episode.key,
        tile: (
          <MusicTile
            title={episode.title}
            detail={describeEpisode(episode, true)}
            artwork={
              <span className="relative block">
                <MusicArtwork src={episode.artworkUrl} label={episode.title} />
                {episode.positionSeconds > 0 &&
                episode.durationSeconds !== null &&
                episode.durationSeconds > 0 ? (
                  <Progress
                    label={t("common.howFarThroughTitle", { title: episode.title })}
                    value={Math.min(episode.positionSeconds / episode.durationSeconds, 1)}
                    max={1}
                    thin
                    full
                    className="absolute inset-x-3 bottom-3"
                  />
                ) : null}
              </span>
            }
            onOpen={() => {
              play(episode);
            }}
          />
        ),
      }))}
    />
  );
};

PodcastEpisodeShelf.displayName = "PodcastEpisodeShelf";

export { PodcastEpisodeShelf };
