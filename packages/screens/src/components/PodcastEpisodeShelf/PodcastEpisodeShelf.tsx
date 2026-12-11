import { MediaCard } from '@ValenceUI/MediaCard';
import { MusicShelf } from '@ValenceScreens/components/MusicShelf/MusicShelf';
import { usePlayEpisode } from '@ValenceClient/podcasts/usePlayEpisode';
import { describeEpisode } from '@ValenceClient/podcasts/describeEpisode';
import type { PodcastEpisodeShelfProps } from './PodcastEpisodeShelf.types';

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
          <MediaCard
            title={episode.title}
            subtitle={describeEpisode(episode, true)}
            shape="square"
            {...(episode.artworkUrl === null ? {} : { imageUrl: episode.artworkUrl })}
            {...(episode.positionSeconds > 0 &&
            episode.durationSeconds !== null &&
            episode.durationSeconds > 0
              ? { watchedFraction: Math.min(episode.positionSeconds / episode.durationSeconds, 1) }
              : {})}
            onSelect={() => {
              play(episode);
            }}
            className="w-full"
          />
        ),
      }))}
    />
  );
};

PodcastEpisodeShelf.displayName = 'PodcastEpisodeShelf';

export { PodcastEpisodeShelf };
