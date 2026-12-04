import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { podcastQueries } from '@ValenceClient/query/podcastQueries';
import { keepPodcastProgress } from '@ValenceClient/podcasts/fetchPodcasts';
import type { MusicPlayerState } from '@ValenceClient/music/createMusicPlayer';

const KEPT_EVERY_SECONDS = 15;

const FINISHED_WITHIN_SECONDS = 30;

/**
 * Keeps how far somebody is through the podcast episode playing: every little while as it plays,
 * whenever it is paused, and as finished once it is within moments of its end.
 *
 * @param state - What the player is doing.
 */
const useKeepEpisodeProgress = (state: MusicPlayerState): void => {
  const cache = useQueryClient();
  const lastKept = useRef({ key: '', at: -Infinity, isPlaying: false });
  const { episode, positionSeconds, durationSeconds, isPlaying } = state;

  useEffect(() => {
    if (episode === null || durationSeconds <= 0) {
      return;
    }

    const was = lastKept.current;
    const isPaused = was.key === episode.key && was.isPlaying && !isPlaying;
    const isDue =
      was.key !== episode.key || Math.abs(positionSeconds - was.at) >= KEPT_EVERY_SECONDS;

    if (!isPaused && !isDue) {
      return;
    }

    lastKept.current = { key: episode.key, at: positionSeconds, isPlaying };

    void keepPodcastProgress({
      episodeKey: episode.key,
      showKey: episode.showKey,
      positionSeconds: Math.floor(positionSeconds),
      durationSeconds: Math.floor(durationSeconds),
      isFinished: durationSeconds - positionSeconds <= FINISHED_WITHIN_SECONDS,
    }).then(() => cache.invalidateQueries({ queryKey: podcastQueries.key }));
  }, [episode, positionSeconds, durationSeconds, isPlaying, cache]);
};

export { useKeepEpisodeProgress };
