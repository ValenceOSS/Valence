import { useState } from 'react';
import { Bin as BinIcon } from '@keyline-icons/react';
import { Badge } from '@ValenceUI/Badge';
import { Button } from '@ValenceUI/Button';
import { FramedPicture } from '@ValenceUI/FramedPicture';
import { Icon } from '@ValenceUI/Icon';
import { ProgressBar } from '@ValenceUI/ProgressBar';
import { describeRequestBadge } from '@ValenceClient/requests/describeRequestBadge';
import { describeRequestProgress } from '@ValenceClient/requests/describeRequestProgress';
import { isMusicRequest } from '@ValenceContracts/functions/isMusicRequest';
import { DownloadProgressReadout } from '@ValenceScreens/components/DownloadProgressReadout/DownloadProgressReadout';
import { MusicArtwork } from '@ValenceScreens/components/MusicArtwork/MusicArtwork';
import { REQUEST_KIND_NAMES } from '@ValenceScreens/requests/REQUEST_KIND_NAMES';
import { costOfRequest } from '@ValenceScreens/requests/costOfRequest';
import { describeDownloadCost } from '@ValenceScreens/requests/describeDownloadCost';
import { say } from '@ValenceI18n/say';
import { sayAgain } from '@ValenceI18n/sayAgain';
import type { RequestRowProps } from './RequestRow.types';

const POSTER_ASPECT = 2 / 3;

/**
 * One thing somebody asked for, as a row of their account's requests: its poster or cover, its name
 * with what kind of thing it is and the library it is for, where it has got to on a badge, and, while
 * it downloads, how far, how fast and how long is left; once it has arrived, what it cost. A button
 * opens it, in the library once it is there and its page until then, and a red bin cancels it while
 * it can still be cancelled.
 *
 * @param request - What was asked for.
 * @param progress - How its downloads are going, where any is.
 * @param libraryName - The library it is for, where that is known.
 * @param onOpen - Told to open it.
 * @param onCancel - Told to cancel it, or nothing where it is too late to.
 */
const RequestRow = ({ request, progress, libraryName, onOpen, onCancel }: RequestRowProps) => {
  const [isMissing, setIsMissing] = useState(false);
  const badge = describeRequestBadge(request);
  const said = describeRequestProgress(request);
  const spent = costOfRequest(request);
  const cost = describeDownloadCost(spent.bytes, spent.seconds);
  const isHere = request.state === 'available' && request.mediaId !== null;
  const note =
    request.refusedBecause === null
      ? badge.detail
      : say('screens.requestsPage.requestsList.refusedRefusedBecause', {
          refusedBecause: sayAgain(request.refusedBecause),
        });

  return (
    <div
      role="listitem"
      className="flex items-center gap-4 border-b border-[var(--surface-line)] px-4 py-3 last:border-b-0"
    >
      {isMusicRequest(request.kind) ? (
        <MusicArtwork
          src={request.posterUrl}
          label={say('common.theCoverOfTitle', { title: request.title })}
          shape={request.kind === 'artist' ? 'round' : 'square'}
          className="w-12 shrink-0"
        />
      ) : (
        <div className="w-12 shrink-0 overflow-hidden rounded-md bg-[var(--surface-hover)]">
          {request.posterUrl === null || isMissing ? (
            <div className="aspect-[2/3]" />
          ) : (
            <FramedPicture
              src={request.posterUrl}
              frame={null}
              aspect={POSTER_ASPECT}
              onError={() => {
                setIsMissing(true);
              }}
            />
          )}
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-[0.9375rem] font-semibold text-text">
          {request.title}
          {request.year === null ? '' : ` (${request.year.toString()})`}
        </span>
        <span className="truncate text-[0.8125rem] text-text-muted">
          {[REQUEST_KIND_NAMES[request.kind], libraryName]
            .filter((part) => part !== null)
            .join(' · ')}
        </span>

        {progress === null ? (
          [said ?? cost, note]
            .filter((part) => part !== null)
            .map((part) => (
              <span key={part} className="break-words text-xs text-text-muted">
                {part}
              </span>
            ))
        ) : (
          <ProgressBar
            label={say('common.howFarTitleHasDownloaded', { title: request.title })}
            value={Math.round(progress.progress * 1000) / 10}
            readout={<DownloadProgressReadout progress={progress} className="text-text-muted" />}
            className="mt-1"
          />
        )}

        <Badge size="sm" tone={badge.tone} className="mt-1 self-start">
          {badge.label}
        </Badge>
      </div>

      <span className="flex shrink-0 items-center gap-1">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            onOpen(request);
          }}
        >
          {isHere ? say('common.open') : say('common.details')}
        </Button>

        {onCancel === null ? null : (
          <Button
            isIconOnly
            variant="ghost"
            size="sm"
            label={say('common.cancelTheRequestForTitle', { title: request.title })}
            onClick={() => {
              onCancel(request);
            }}
          >
            <Icon of={BinIcon} size={16} tone="danger" />
          </Button>
        )}
      </span>
    </div>
  );
};

RequestRow.displayName = 'RequestRow';

export { RequestRow };
