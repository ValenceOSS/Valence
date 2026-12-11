import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check as CheckIcon, Plus as PlusIcon } from '@keyline-icons/react';
import { Pause as PauseFilledIcon, Play as PlayFilledIcon } from '@keyline-icons/react/fill';
import { Button } from '@ValenceUI/Button';
import { CouldNotRead } from '@ValenceUI/CouldNotRead';
import { Icon } from '@ValenceUI/Icon';
import { Spinner } from '@ValenceUI/Spinner';
import { cn } from '@ValenceUI/cn';
import { notify } from '@ValenceUI/notify';
import { podcastQueries } from '@ValenceClient/query/podcastQueries';
import { followPodcast } from '@ValenceClient/podcasts/fetchPodcasts';
import { usePlayEpisode } from '@ValenceClient/podcasts/usePlayEpisode';
import { useMusicPlayer } from '@ValenceClient/music/useMusicPlayer';
import { MusicArtwork } from '@ValenceScreens/components/MusicArtwork/MusicArtwork';
import { MusicHeader } from '@ValenceScreens/components/MusicHeader/MusicHeader';
import { MUSIC_LANES } from '@ValenceScreens/music/musicLanes';
import { PLAY_ON_ARTWORK } from '@ValenceScreens/music/PLAY_ON_ARTWORK';
import { PodcastEpisodeRow } from './components/PodcastEpisodeRow/PodcastEpisodeRow';
import type { PodcastViewProps } from './PodcastView.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

const ABOUT_FOLDS_AT = 240;

/**
 * A podcast, laid out as an album is: a banner melted from its artwork with its name and who makes
 * it, one wide button that plays the newest episode not yet finished — resuming it where it was
 * left, or pausing and resuming whichever of its episodes is playing — and a square to follow it or
 * stop; then what the show is about, folded to a few lines where it runs long; then its episodes,
 * newest first, each a row of its own.
 *
 * @param showKey - The show.
 */
const PodcastView = ({ showKey }: PodcastViewProps) => {
  const asked = useQuery(podcastQueries.show(showKey));
  const cache = useQueryClient();
  const play = usePlayEpisode();
  const { state, player } = useMusicPlayer();
  const [isAboutOpen, setIsAboutOpen] = useState(false);

  if (asked.isPending) {
    return <Spinner isPageCentered label={say('screens.podcasts.readingThePodcast')} />;
  }

  if (asked.isError) {
    return (
      <CouldNotRead
        said={say('error.podcasts.thatShowCouldNotBeRead')}
        isTryingAgain={asked.isFetching}
        onTryAgain={() => {
          void asked.refetch();
        }}
      />
    );
  }

  const { show, about } = asked.data;
  const playing = state.episode;
  const episodes = asked.data.episodes.map((episode) =>
    playing?.key === episode.key
      ? { ...episode, positionSeconds: Math.round(state.positionSeconds) }
      : episode,
  );
  const isThisShowPlaying = playing !== null && playing.showKey === show.key;
  const next = episodes.find((episode) => !episode.isFinished) ?? episodes[0];
  const isAboutLong = about !== null && about.length > ABOUT_FOLDS_AT;

  return (
    <article className="flex flex-col">
      <MusicHeader
        eyebrow={say('common.podcast')}
        title={show.title}
        backdrop={show.artworkUrl}
        artwork={<MusicArtwork src={show.artworkUrl} label={show.title} className="w-full" />}
        details={
          <>
            {show.author === null ? null : (
              <span className="font-semibold text-text">{show.author}</span>
            )}
            <span>
              {show.author === null ? '' : '· '}
              {sayCount('common.count.episodes', episodes.length)}
            </span>
          </>
        }
        actions={
          <>
            <Button
              variant="confirm"
              size="none"
              data-music-play
              className={PLAY_ON_ARTWORK}
              disabled={next === undefined && !isThisShowPlaying}
              hasTooltip={false}
              onClick={() => {
                if (isThisShowPlaying) {
                  player.toggle();

                  return;
                }

                if (next !== undefined) {
                  play(next);
                }
              }}
            >
              <Icon
                of={isThisShowPlaying && state.isPlaying ? PauseFilledIcon : PlayFilledIcon}
                size={20}
              />
              {isThisShowPlaying
                ? state.isPlaying
                  ? say('common.pause')
                  : say('common.resume')
                : next !== undefined && next.positionSeconds > 0 && !next.isFinished
                  ? say('common.resume')
                  : say('common.play')}
            </Button>

            <Button
              variant="ghost"
              size="none"
              label={show.isFollowed ? say('common.following') : say('common.follow')}
              aria-pressed={show.isFollowed}
              onClick={() => {
                void followPodcast(show.key, !show.isFollowed).then((isSaved) => {
                  if (!isSaved) {
                    notify.say(say('common.thatCouldNotBeSavedTryAgain'));

                    return;
                  }

                  void cache.invalidateQueries({ queryKey: podcastQueries.key });
                });
              }}
            >
              <Icon of={show.isFollowed ? CheckIcon : PlusIcon} size={20} />
            </Button>
          </>
        }
      />

      {about === null ? null : (
        <section
          aria-label={say('common.about')}
          className={cn('flex max-w-3xl flex-col items-start gap-1 pt-2 pb-6', MUSIC_LANES.page)}
        >
          <p
            className={cn(
              'text-sm leading-relaxed text-text-muted',
              isAboutLong && !isAboutOpen ? 'line-clamp-3' : '',
            )}
          >
            {about}
          </p>
          {isAboutLong ? (
            <Button
              variant="link"
              size="none"
              hasTooltip={false}
              className="text-sm font-semibold text-text"
              onClick={() => {
                setIsAboutOpen((was) => !was);
              }}
            >
              {isAboutOpen ? say('screens.announcementNotice.showLess') : say('common.showMore')}
            </Button>
          ) : null}
        </section>
      )}

      <section aria-label={say('common.episodes')} className="flex flex-col gap-2 pb-12">
        <h2 className={cn('text-lg font-semibold tracking-tight text-text', MUSIC_LANES.page)}>
          {say('common.episodes')}
        </h2>

        <ul className={cn('flex flex-col', MUSIC_LANES.tracks)}>
          {episodes.map((episode) => (
            <li key={episode.key} className="border-b border-[var(--surface-line)] last:border-b-0">
              <PodcastEpisodeRow
                episode={episode}
                showArtworkUrl={show.artworkUrl}
                isCurrent={playing?.key === episode.key}
                isPlaying={playing?.key === episode.key && state.isPlaying}
                onPlay={() => {
                  if (playing?.key === episode.key) {
                    player.toggle();

                    return;
                  }

                  play(episode);
                }}
              />
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
};

PodcastView.displayName = 'PodcastView';

export { PodcastView };
