import type { PodcastEpisode } from '@ValenceContracts/schemas/Podcast';
import { say } from '@ValenceI18n/say';

const MINUTE = 60;

/**
 * A line saying what an episode is: its show where asked, when it came out, and how long it lasts —
 * or how long is left of it, where somebody is partway through, or that it was played.
 *
 * @param episode - The episode.
 * @param namesShow - Whether to say which show it is from.
 * @returns The line.
 */
const describeEpisode = (episode: PodcastEpisode, namesShow: boolean): string => {
  const total = episode.durationSeconds;
  const left = total === null ? null : Math.max(total - episode.positionSeconds, 0);
  const length = episode.isFinished
    ? say('screens.podcasts.played')
    : left === null
      ? null
      : episode.positionSeconds > 0
        ? say('screens.podcasts.minutesLeft', { minutes: Math.max(Math.round(left / MINUTE), 1) })
        : say('screens.adminArea.titlePage.minutesLong', {
            minutes: Math.max(Math.round(left / MINUTE), 1),
          });
  const date =
    episode.publishedAt === null
      ? null
      : new Date(episode.publishedAt).toLocaleDateString(undefined, {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        });

  return [namesShow ? episode.showTitle : null, date, length]
    .filter((part) => part !== null)
    .join(' · ');
};

export { describeEpisode };
