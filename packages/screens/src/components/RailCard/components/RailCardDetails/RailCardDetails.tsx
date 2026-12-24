import { MoreHorizontal as MoreHorizontalIcon } from '@keyline-icons/react';
import { Play as PlayFilledIcon } from '@keyline-icons/react/fill';
import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { ButtonMenu } from '@ValenceLabs/core/components/ButtonMenu/ButtonMenu';
import { DropdownItem } from '@ValenceLabs/core/components/DropdownItem/DropdownItem';
import { cn } from '@ValenceLabs/core/functions/cn';
import { useRailCardClose } from '@ValenceLabs/core/components/RailCard/useRailCardClose';
import { useQuery } from '@tanstack/react-query';
import { libraryQueries } from '@ValenceClient/query/libraryQueries';
import { formatDuration } from '@ValenceCore/functions/formatDuration';
import { showSlug } from '@ValenceCore/functions/showSlug';
import { MediaFacts } from '@ValenceScreens/components/MediaFacts/MediaFacts';
import { PlayWithRestart } from '@ValenceScreens/components/PlayWithRestart/PlayWithRestart';
import { TitleBadges } from '@ValenceScreens/components/TitleBadges/TitleBadges';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';
import type { RailCardDetailsProps } from './RailCardDetails.types';

const GENRE_LIMIT = 3;

/**
 * What an opened card has to say about its title, read once it opens, and the way to play it, with
 * whatever else can be done with it beside the play button, folded into a menu where there is more
 * than one thing.
 *
 * @param media - The title.
 * @param isSeries - Whether the card stands for a whole programme.
 * @param unwatchedCount - For a programme, how many of its episodes are left to watch.
 * @param isSeenThrough - For a programme, whether every season that has aired is watched.
 * @param shownFraction - How far through it this viewer is.
 * @param resumeSeconds - Where they left it.
 * @param extras - What else can be done with it.
 * @param onPlay - Told to play it, and where from.
 * @param onOpenShow - Told to open the programme an episode belongs to.
 */
const RailCardDetails = ({
  media,
  isSeries,
  unwatchedCount,
  isSeenThrough,
  shownFraction,
  resumeSeconds,
  extras,
  onPlay,
  onOpenShow,
}: RailCardDetailsProps) => {
  const close = useRailCardClose();
  const named = media.seriesId ?? showSlug(media.seriesTitle ?? '');
  const asked = useQuery({ ...libraryQueries.detail(media.id), enabled: !isSeries });
  const asking = useQuery({
    ...libraryQueries.show(media.libraryId, named === '' ? null : named),
    enabled: isSeries,
  });
  const detail = isSeries ? null : (asked.data ?? null);
  const show = isSeries ? (asking.data ?? null) : null;
  const told = isSeries ? (show?.overview ?? null) : (detail?.metadata.overview ?? null);
  const rated = isSeries ? show : (detail?.metadata ?? null);
  const ageRating =
    rated === null ||
    rated.certification === null ||
    rated.certification === undefined ||
    rated.certification === '' ||
    rated.certificationRegion === null ||
    rated.certificationRegion === undefined
      ? null
      : { certification: rated.certification, region: rated.certificationRegion };
  const genres = isSeries ? (show?.genres ?? []) : (detail?.metadata.genres ?? []);
  const choose = (extra: (typeof extras)[number]) => {
    extra.onChoose();

    if (extra.closes) {
      close();
    }
  };
  const lead = isSeries
    ? show === null
      ? null
      : [
          show.seasonCount === 1 ? null : sayCount('common.count.seasons', show.seasonCount),
          sayCount('common.count.episodes', show.episodeCount),
          unwatchedCount === undefined || (unwatchedCount === 0 && !isSeenThrough)
            ? null
            : unwatchedCount === 0
              ? say('screens.railCard.allWatched')
              : sayCount('screens.railCard.episodesLeft', unwatchedCount),
        ]
          .filter((part) => part !== null)
          .join(' · ')
    : media.seriesTitle === null || media.seriesTitle === undefined
      ? null
      : media.title;

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col gap-3 overflow-hidden p-4 text-start">
      {lead === null ? null : (
        <span className="min-w-0 truncate text-xs font-medium text-muted">{lead}</span>
      )}

      {onOpenShow === undefined || media.seriesTitle === null || media.seriesTitle === undefined ? (
        <span className="text-xl leading-tight font-semibold tracking-[-0.02em] text-text">
          {media.seriesTitle ?? media.title}
        </span>
      ) : (
        <Button
          variant="plain"
          morph={false}
          tooltip={false}
          aria-label={say('screens.railCard.aboutSeriesTitle', { seriesTitle: media.seriesTitle })}
          onClick={(event) => {
            event.stopPropagation();
            onOpenShow(media);
          }}
          className="h-auto self-start p-0 text-start text-xl leading-tight font-semibold tracking-[-0.02em] text-text underline-offset-4 hover:underline"
        >
          {media.seriesTitle}
        </Button>
      )}

      <span className="flex min-h-0 shrink flex-col gap-3">
        <MediaFacts
          media={
            show === null
              ? detail === null
                ? media
                : { ...media, sizeBytes: detail.sizeBytes }
              : { ...media, rating: show.rating ?? null, year: show.year ?? null }
          }
          hasEpisode={!isSeries}
          hasRuntime={!isSeries}
          hasSize={!isSeries}
          ageRating={isSeries ? ageRating : null}
          size="xs"
          tone="muted"
        />

        {isSeries ? null : <TitleBadges detail={detail} />}

        {told === null || told === '' ? null : (
          <span className="line-clamp-3 min-h-0 shrink overflow-hidden text-xs leading-relaxed text-muted">
            {told}
          </span>
        )}

        {genres.length === 0 ? null : (
          <span className="flex shrink-0 flex-wrap gap-1.5">
            {genres.slice(0, GENRE_LIMIT).map((genre) => (
              <Badge key={genre} size="sm">
                {genre}
              </Badge>
            ))}
          </span>
        )}
      </span>

      <span className="flex shrink-0 pt-1">
        <PlayWithRestart
          size="md"
          {...(extras.length === 0
            ? {}
            : {
                more: (shape: string) =>
                  extras.length > 1 ? (
                    <Button
                      variant="plain"
                      morph={false}
                      icon={MoreHorizontalIcon}
                      label={say('screens.railCard.moreToDoWithTitle', { title: media.title })}
                      className={cn(shape, '[--h:40px]')}
                    >
                      <ButtonMenu>
                        {extras.map((extra) => (
                          <DropdownItem
                            key={extra.id}
                            icon={extra.icon}
                            onClick={() => {
                              choose(extra);
                            }}
                          >
                            {extra.label}
                          </DropdownItem>
                        ))}
                      </ButtonMenu>
                    </Button>
                  ) : (
                    extras.map((extra) => (
                      <Button
                        key={extra.id}
                        variant="plain"
                        morph={false}
                        icon={extra.icon}
                        label={extra.label}
                        className={cn(shape, '[--h:40px]')}
                        onClick={(event) => {
                          event.stopPropagation();
                          choose(extra);
                        }}
                      />
                    ))
                  ),
              })}
          {...(resumeSeconds === undefined
            ? {}
            : {
                onStartAgain: () => {
                  onPlay(media, 0);
                },
              })}
        >
          <Button
            variant="primary"
            morph={false}
            icon={PlayFilledIcon}
            className="[--h:40px]"
            {...(resumeSeconds === undefined || shownFraction === undefined
              ? {}
              : { progress: shownFraction * 100, progressLabel: say('common.watched') })}
            onClick={(event) => {
              event.stopPropagation();
              onPlay(media, resumeSeconds ?? 0);
            }}
          >
            {resumeSeconds === undefined
              ? say('common.play')
              : say('screens.railCard.resumeFromResumeSeconds', {
                  resumeSeconds: formatDuration(resumeSeconds),
                })}
          </Button>
        </PlayWithRestart>
      </span>
    </div>
  );
};

RailCardDetails.displayName = 'RailCardDetails';

export { RailCardDetails };
