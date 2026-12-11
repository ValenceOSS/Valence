import { Check as CheckIcon } from '@keyline-icons/react';
import { Pause as PauseFilledIcon, Play as PlayFilledIcon } from '@keyline-icons/react/fill';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { cn } from '@ValenceUI/cn';
import { describeEpisode } from '@ValenceClient/podcasts/describeEpisode';
import { episodeDateOf } from '@ValenceClient/podcasts/episodeDateOf';
import { MusicArtwork } from '@ValenceScreens/components/MusicArtwork/MusicArtwork';
import { Equaliser } from '@ValenceScreens/components/Equaliser/Equaliser';
import type { PodcastEpisodeRowProps } from './PodcastEpisodeRow.types';
import { say } from '@ValenceI18n/say';

/**
 * One episode of a podcast, as a row of its page: the day it came out, its title and the start of
 * its notes, then a round play button beside how long it lasts — how long is left, with a bar of
 * how far it has got, where it is partway through, or a tick where it was played. Its own picture
 * stands at its start where it has one other than the show's. The whole row plays it, from where it
 * was left, and pauses it where it is the one playing, which is set in bold beside a moving
 * equaliser the way a playing song is.
 *
 * @param episode - The episode, with how far through it is as it plays.
 * @param showArtworkUrl - The show's picture, which an episode need not repeat.
 * @param isCurrent - Whether it is the episode loaded to play.
 * @param isPlaying - Whether it is playing now.
 * @param onPlay - Plays it, or pauses or resumes it where it is the current one.
 */
const PodcastEpisodeRow = ({
  episode,
  showArtworkUrl,
  isCurrent,
  isPlaying,
  onPlay,
}: PodcastEpisodeRowProps) => {
  const date = episodeDateOf(episode);
  const length = describeEpisode({ ...episode, publishedAt: null }, false);
  const through =
    episode.isFinished || episode.durationSeconds === null || episode.durationSeconds <= 0
      ? 0
      : Math.min(episode.positionSeconds / episode.durationSeconds, 1);
  const hasOwnArtwork = episode.artworkUrl !== null && episode.artworkUrl !== showArtworkUrl;

  return (
    <Button
      variant="row"
      size="none"
      label={
        isCurrent && isPlaying
          ? say('common.pauseTitle', { title: episode.title })
          : say('common.playTitle', { title: episode.title })
      }
      hasTooltip={false}
      className="group flex w-full items-start gap-4 rounded-xl px-3 py-4 text-start"
      onClick={onPlay}
    >
      {hasOwnArtwork ? (
        <MusicArtwork src={episode.artworkUrl} label={episode.title} className="size-16 shrink-0" />
      ) : null}

      <span className="flex min-w-0 flex-1 flex-col gap-1">
        {date === null ? null : <span className="text-xs text-text-muted">{date}</span>}
        <span
          className={cn(
            'line-clamp-2 text-[0.9375rem] leading-snug',
            isCurrent
              ? 'font-bold text-text'
              : episode.isFinished
                ? 'font-semibold text-text-muted'
                : 'font-semibold text-text',
          )}
        >
          {episode.title}
        </span>
        {episode.summary === null ? null : (
          <span className="line-clamp-2 text-sm leading-relaxed text-text-muted">
            {episode.summary}
          </span>
        )}

        <span className="mt-2 flex items-center gap-3 text-xs font-medium text-text-muted">
          <span
            aria-hidden
            className={cn(
              'flex size-8 shrink-0 items-center justify-center rounded-full transition-colors duration-[var(--duration-base)] ease-[ease]',
              isCurrent
                ? 'bg-[var(--color-confirm)] text-[var(--color-on-confirm)]'
                : 'bg-[var(--surface-active)] text-text group-hover:bg-[var(--color-confirm)] group-hover:text-[var(--color-on-confirm)]',
            )}
          >
            <Icon
              of={isCurrent && isPlaying ? PauseFilledIcon : PlayFilledIcon}
              size={14}
              className={isCurrent && isPlaying ? '' : 'translate-x-[7%]'}
            />
          </span>

          {isCurrent && isPlaying ? <Equaliser label={say('common.playing')} /> : null}
          {episode.isFinished ? <Icon of={CheckIcon} size={14} /> : null}
          {length === '' ? null : <span>{length}</span>}

          {through > 0 ? (
            <span className="h-1 w-20 overflow-hidden rounded-full bg-[var(--surface-active)]">
              <span
                className="block h-full rounded-full bg-text-muted"
                style={{ width: `${(through * 100).toFixed(1)}%` }}
              />
            </span>
          ) : null}
        </span>
      </span>
    </Button>
  );
};

PodcastEpisodeRow.displayName = 'PodcastEpisodeRow';

export { PodcastEpisodeRow };
