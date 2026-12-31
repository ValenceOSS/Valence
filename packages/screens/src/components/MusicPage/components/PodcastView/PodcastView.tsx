import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check as CheckIcon, Plus as PlusIcon } from "@keyline-icons/react";
import { Pause as PauseFilledIcon, Play as PlayFilledIcon } from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { ReadMore } from "@ValenceLabs/core/components/ReadMore/ReadMore";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { cn } from "@ValenceLabs/core/functions/cn";
import { failed } from "@ValenceLabs/core/components/Toast/failed";
import { podcastQueries } from "@ValenceClient/query/podcastQueries";
import { followPodcast } from "@ValenceClient/podcasts/fetchPodcasts";
import { usePlayEpisode } from "@ValenceClient/podcasts/usePlayEpisode";
import { useMusicPlayer } from "@ValenceClient/music/useMusicPlayer";
import { MusicArtwork } from "@ValenceScreens/components/MusicArtwork/MusicArtwork";
import { MusicHeader } from "@ValenceScreens/components/MusicHeader/MusicHeader";
import { MUSIC_LANES } from "@ValenceScreens/music/musicLanes";
import { PodcastEpisodeRow } from "@ValenceScreens/components/MusicPage/components/PodcastView/components/PodcastEpisodeRow/PodcastEpisodeRow";
import type { PodcastViewProps } from "@ValenceScreens/components/MusicPage/components/PodcastView/PodcastView.types";
import { t } from "@ValenceI18n/t";

/**
 * A podcast, laid out as an album is: a banner melted from its artwork with its name and who makes
 * it, one wide button that plays the newest episode not yet finished — resuming it where it was
 * left, or pausing and resuming whichever of its episodes is playing — and a square to follow it or
 * stop; then what the show is about, cut to three lines where it runs past them; then its episodes,
 * newest first, each a row of its own.
 *
 * @param showKey - The show.
 */
const PodcastView = ({ showKey }: PodcastViewProps) => {
  const asked = useQuery(podcastQueries.show(showKey));
  const cache = useQueryClient();
  const play = usePlayEpisode();
  const { state, player } = useMusicPlayer();

  if (asked.isPending) {
    return <Spinner center="page" label={t("screens.podcasts.readingThePodcast")} />;
  }

  if (asked.isError) {
    return (
      <ErrorState
        title={t("error.podcasts.thatShowCouldNotBeRead")}
        tryingAgain={asked.isFetching}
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

  return (
    <article className="flex flex-col">
      <MusicHeader
        eyebrow={t("common.podcast")}
        title={show.title}
        backdrop={show.artworkUrl}
        artwork={<MusicArtwork src={show.artworkUrl} label={show.title} className="w-full" />}
        details={
          <>
            {show.author === null ? null : (
              <span className="font-semibold text-text">{show.author}</span>
            )}
            <span>
              {show.author === null ? "" : "· "}
              {t("common.count.episodes", { count: episodes.length })}
            </span>
          </>
        }
        actions={
          <>
            <Button
              size="lg"
              icon={isThisShowPlaying && state.isPlaying ? PauseFilledIcon : PlayFilledIcon}
              data-music-play
              className="w-full"
              disabled={next === undefined && !isThisShowPlaying}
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
              {isThisShowPlaying
                ? state.isPlaying
                  ? t("common.pause")
                  : t("common.resume")
                : next !== undefined && next.positionSeconds > 0 && !next.isFinished
                  ? t("common.resume")
                  : t("common.play")}
            </Button>

            <Button
              variant="ghost"
              size="lg"
              icon={show.isFollowed ? CheckIcon : PlusIcon}
              label={show.isFollowed ? t("common.following") : t("common.follow")}
              pressed={show.isFollowed}
              onClick={() => {
                void followPodcast(show.key, !show.isFollowed).then((isSaved) => {
                  if (!isSaved) {
                    failed(t("common.thatCouldNotBeSavedTryAgain"));

                    return;
                  }

                  void cache.invalidateQueries({ queryKey: podcastQueries.key });
                });
              }}
            />
          </>
        }
      />

      {about === null ? null : (
        <section
          aria-label={t("common.about")}
          className={cn("flex max-w-3xl flex-col items-start gap-1 pt-2 pb-6", MUSIC_LANES.page)}
        >
          <ReadMore lines={3} className="text-sm leading-relaxed text-muted">
            {about}
          </ReadMore>
        </section>
      )}

      <section aria-label={t("common.episodes")} className="flex flex-col gap-2 pb-12">
        <h2 className={cn("text-lg font-semibold tracking-tight text-text", MUSIC_LANES.page)}>
          {t("common.episodes")}
        </h2>

        <ul className={cn("flex flex-col", MUSIC_LANES.tracks)}>
          {episodes.map((episode) => (
            <li key={episode.key} className="border-b border-line last:border-b-0">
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

PodcastView.displayName = "PodcastView";

export { PodcastView };
