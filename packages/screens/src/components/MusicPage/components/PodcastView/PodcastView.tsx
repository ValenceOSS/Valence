import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Play as PlayFilledIcon } from '@keyline-icons/react/fill';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { Spinner } from '@ValenceUI/Spinner';
import { notify } from '@ValenceUI/notify';
import { podcastQueries } from '@ValenceClient/query/podcastQueries';
import { followPodcast } from '@ValenceClient/podcasts/fetchPodcasts';
import { CouldNotRead } from '@ValenceUI/CouldNotRead';
import { MusicArtwork } from '@ValenceScreens/components/MusicArtwork/MusicArtwork';
import { MUSIC_LANES } from '@ValenceScreens/music/musicLanes';
import { describeEpisode } from '@ValenceScreens/podcasts/describeEpisode';
import { usePlayEpisode } from '@ValenceScreens/podcasts/usePlayEpisode';
import type { PodcastViewProps } from './PodcastView.types';
import { say } from '@ValenceI18n/say';

/**
 * A podcast: its artwork, its name and who makes it, a button to follow it or stop, and its
 * episodes, newest first, each saying when it came out and how long is left of it, and playing from
 * where it was left when chosen.
 *
 * @param showKey - The show.
 */
const PodcastView = ({ showKey }: PodcastViewProps) => {
  const asked = useQuery(podcastQueries.show(showKey));
  const cache = useQueryClient();
  const play = usePlayEpisode();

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

  const { show, episodes } = asked.data;

  return (
    <article className="flex flex-col gap-8 pt-6 pb-12">
      <header className={`flex flex-col gap-6 sm:flex-row sm:items-end ${MUSIC_LANES.page}`}>
        <MusicArtwork src={show.artworkUrl} label={show.title} isLifted className="w-40 shrink-0" />
        <div className="flex min-w-0 flex-col gap-2">
          <span className="text-sm font-medium text-text-muted">{say('common.podcast')}</span>
          <h1 className="text-4xl font-bold tracking-tight text-text">{show.title}</h1>
          {show.author === null ? null : <p className="text-text-muted">{show.author}</p>}
          <div>
            <Button
              variant={show.isFollowed ? 'secondary' : 'confirm'}
              size="sm"
              isPill
              onClick={() => {
                void followPodcast(show.key, !show.isFollowed).then((isSaved) => {
                  if (!isSaved) {
                    notify.say(say('screens.podcasts.thatCouldNotBeSaved'));

                    return;
                  }

                  void cache.invalidateQueries({ queryKey: podcastQueries.key });
                });
              }}
            >
              {show.isFollowed ? say('screens.podcasts.following') : say('screens.podcasts.follow')}
            </Button>
          </div>
        </div>
      </header>

      <ul className={`flex flex-col ${MUSIC_LANES.tracks}`}>
        {episodes.map((episode) => (
          <li key={episode.key}>
            <Button
              variant="row"
              size="none"
              label={say('screens.podcasts.playEpisode', { title: episode.title })}
              hasTooltip={false}
              className="flex w-full items-start gap-4 text-start"
              onClick={() => {
                play(episode);
              }}
            >
              <span className="mt-1 flex size-9 shrink-0 items-center justify-center text-text-muted">
                <Icon of={PlayFilledIcon} size={18} />
              </span>
              <span className="flex min-w-0 flex-col gap-1 py-1">
                <span
                  className={`text-base font-semibold ${episode.isFinished ? 'text-text-muted' : 'text-text'}`}
                >
                  {episode.title}
                </span>
                <span className="text-sm text-text-muted">{describeEpisode(episode, false)}</span>
                {episode.summary === null ? null : (
                  <span className="line-clamp-2 text-sm text-text-muted">{episode.summary}</span>
                )}
              </span>
            </Button>
          </li>
        ))}
      </ul>
    </article>
  );
};

PodcastView.displayName = 'PodcastView';

export { PodcastView };
