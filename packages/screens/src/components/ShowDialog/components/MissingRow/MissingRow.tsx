import { useState } from 'react';
import { Info as InfoIcon } from '@keyline-icons/react';
import { Badge } from '@ValenceUI/Badge';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { describeMissingEpisode } from '@ValenceClient/library/describeMissingEpisode';
import { nameEpisodeOnTheWay } from '@ValenceClient/requests/nameEpisodeOnTheWay';
import { STATUS_LOOK } from '@ValenceClient/status/STATUS_LOOK';
import { MissingEpisodeDialog } from './components/MissingEpisodeDialog/MissingEpisodeDialog';
import type { MissingRowProps } from './MissingRow.types';
import { say } from '@ValenceI18n/say';

/**
 * An episode the catalogue says exists and this library does not have, drawn in place among the ones
 * it does — so a gap is visible where it falls rather than being something to notice by counting.
 * Where somebody has asked for it already, it says how far it has got in place of asking for it,
 * and offers to add whoever is watching to that request where somebody else made it.
 *
 * @param showTitle - The show it is from.
 * @param episodeNumber - Which episode is missing.
 * @param title - What the catalogue calls it.
 * @param stillUrl - The catalogue's own still, where it has one.
 * @param airs - When it aired or airs, in words, where the catalogue dates it.
 * @param overview - What the catalogue says happens in it, which is what there is to read about it.
 * @param seasonNumber - Which season it is in, where it has one.
 * @param logoMediaId - An episode of the show that has its lettering.
 * @param castMediaId - An episode of the show to read the cast from.
 * @param genres - The show's genres.
 * @param onOpenPerson - Told which performer to open, where opening one is offered.
 * @param onRequest - Told to ask for what is missing, where whoever is watching may ask.
 * @param onTheWay - How far it has got, where somebody asked for it.
 * @param onJoin - Told to add whoever is watching to the request for it, where they may.
 * @param isJoining - Whether that is under way.
 */
const MissingRow = ({
  showTitle,
  episodeNumber,
  title,
  stillUrl,
  airs,
  overview,
  seasonNumber,
  logoMediaId,
  castMediaId,
  genres,
  onOpenPerson,
  onRequest,
  onTheWay = null,
  onJoin,
  isJoining = false,
}: MissingRowProps) => {
  const [isReading, setIsReading] = useState(false);
  const named =
    title === undefined
      ? say('screens.showDialog.missingRow.episodeEpisodeNumber', {
          episodeNumber: episodeNumber.toString(),
        })
      : `${episodeNumber.toString()}. ${title}`;
  const standing = describeMissingEpisode(airs ?? '', onTheWay);
  const hasOverview = overview !== undefined && overview !== null && overview !== '';
  const asks =
    onTheWay === null
      ? onRequest === undefined
        ? null
        : { label: say('common.request'), onPress: onRequest, isLoading: false }
      : onJoin === undefined
        ? null
        : { label: say('common.iWantThisToo'), onPress: onJoin, isLoading: isJoining };

  return (
    <div className="flex flex-wrap items-center gap-3 py-3">
      <span className="flex min-w-[min(100%,24rem)] flex-1 basis-96 items-center gap-4 text-start">
        <span className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-lg bg-surface-raised ring-1 ring-dashed ring-line sm:w-36">
          {stillUrl === null || stillUrl === undefined ? null : (
            <img
              src={stillUrl}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover opacity-40 grayscale"
            />
          )}
        </span>

        <span className="flex min-w-0 flex-col gap-1">
          <span className="truncate text-sm font-medium text-text-muted">{named}</span>
          <span className="font-body text-xs text-text-muted">{standing}</span>
        </span>
      </span>

      {asks === null && onTheWay === null && !hasOverview ? null : (
        <span className="ms-auto flex shrink-0 items-center gap-2">
          {onTheWay === null || asks !== null ? null : (
            <Badge
              size="sm"
              tone={
                onTheWay === 'downloading'
                  ? STATUS_LOOK.working.tone
                  : onTheWay === 'awaitingApproval'
                    ? STATUS_LOOK.attention.tone
                    : STATUS_LOOK.queued.tone
              }
            >
              {nameEpisodeOnTheWay(onTheWay)}
            </Badge>
          )}

          <span className="flex items-center">
            {asks === null ? null : (
              <Button
                variant="confirm"
                size="md"
                isLoading={asks.isLoading}
                {...(hasOverview ? { joins: 'next' as const } : {})}
                onClick={asks.onPress}
              >
                {asks.label}
              </Button>
            )}

            {!hasOverview ? null : (
              <Button
                variant="secondary"
                size="md"
                isIconOnly
                {...(asks === null ? {} : { joins: 'previous' as const })}
                className={asks === null ? '' : 'border-s-0'}
                label={say('common.aboutTitle', { title: title ?? named })}
                onClick={() => {
                  setIsReading(true);
                }}
              >
                <Icon of={InfoIcon} size={16} />
              </Button>
            )}
          </span>
        </span>
      )}

      <MissingEpisodeDialog
        isOpen={isReading}
        showTitle={showTitle}
        title={named}
        episodeNumber={episodeNumber}
        seasonNumber={seasonNumber}
        airs={airs}
        stillUrl={stillUrl}
        overview={overview}
        logoMediaId={logoMediaId}
        castMediaId={castMediaId}
        genres={genres}
        onOpenPerson={onOpenPerson}
        onRequest={onRequest}
        onTheWay={onTheWay}
        onJoin={onJoin}
        isJoining={isJoining}
        onClose={() => {
          setIsReading(false);
        }}
      />
    </div>
  );
};

MissingRow.displayName = 'MissingRow';

export { MissingRow };
