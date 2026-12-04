import { useCallback } from 'react';
import { theMusicPlayer } from '@ValenceClient/music/theMusicPlayer';
import type { PodcastEpisode } from '@ValenceContracts/schemas/Podcast';

/**
 * Plays a podcast's episode in place of whatever was playing, from where it was left, or from the
 * start where it was finished.
 *
 * @returns What plays an episode.
 */
const usePlayEpisode = () => {
  const player = theMusicPlayer();

  return useCallback(
    (episode: PodcastEpisode) => {
      player.playEpisode(
        {
          key: episode.key,
          showKey: episode.showKey,
          title: episode.title,
          showTitle: episode.showTitle,
          artworkUrl: episode.artworkUrl,
          audioUrl: episode.audioUrl,
          durationSeconds: episode.durationSeconds,
        },
        episode.isFinished ? 0 : episode.positionSeconds,
      );
    },
    [player],
  );
};

export { usePlayEpisode };
