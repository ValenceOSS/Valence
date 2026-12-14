import { useState } from 'react';
import { Unlink as UnlinkIcon } from '@keyline-icons/react/fill';
import { Badge } from '@ValenceUI/Badge';
import { Button } from '@ValenceUI/Button';
import { FramedPicture } from '@ValenceUI/FramedPicture';
import { Icon } from '@ValenceUI/Icon';
import { cn } from '@ValenceUI/cn';
import { bookCoverUrl } from '@ValenceClient/books/fetchBooks';
import { artworkUrl } from '@ValenceClient/library/artworkUrl';
import { nameTheNextEpisode } from '@ValenceClient/playback/nameTheNextEpisode';
import { saidOpened } from '@ValenceClient/sharing/saidOpened';
import { saidWhen } from '@ValenceClient/format/saidWhen';
import { shareStanding } from '@ValenceClient/sharing/shareStanding';
import { untilWhen } from '@ValenceClient/sharing/untilWhen';
import { say } from '@ValenceI18n/say';
import type { Share } from '@ValenceContracts/schemas/Share';
import type { ShareRowProps } from './ShareRow.types';

const POSTER_ASPECT = 2 / 3;

/**
 * Where a link's poster or cover is: a book's cover, or the poster a film or programme is shown
 * by, the programme's own for an episode.
 *
 * @param share - The link.
 * @returns The picture's address, or nothing where there is none.
 */
const posterOf = (share: Share): string | null =>
  share.kind === 'book' && share.bookId !== null
    ? bookCoverUrl(share.bookId)
    : share.artworkMediaId === null
      ? null
      : artworkUrl(share.artworkMediaId, 'poster', {
          isOfTitle: share.kind === 'series' || share.episode !== null,
          size: 'small',
        });

/**
 * One link somebody has handed out, as a history row is drawn: the poster of what it opens, its
 * name with the episode under it or that it is the whole series, when it was made and how often it
 * has been opened, how it stands on a badge of its own with what will end it, and a button to revoke
 * it while it can be.
 *
 * @param share - The link.
 * @param now - What to treat as now, so its standing can be tested.
 * @param onWithdraw - Told the link should be revoked.
 */
const ShareRow = ({ share, now, onWithdraw }: ShareRowProps) => {
  const [isMissing, setIsMissing] = useState(false);
  const standing = shareStanding(share, now);
  const poster = posterOf(share);
  const made = saidWhen(share.createdAt);
  const opened =
    share.views === 0
      ? say('screens.accountArea.sharePanel.notOpenedYet')
      : say('screens.accountArea.sharePanel.openedTimes', { times: saidOpened(share) });
  const episode =
    share.kind === 'series'
      ? say('common.wholeSeries')
      : share.episode === null
        ? null
        : nameTheNextEpisode({
            title: share.episode.title ?? '',
            seasonNumber: share.episode.seasonNumber,
            episodeNumber: share.episode.episodeNumber,
          });
  const under = episode === '' ? null : episode;

  return (
    <div
      role="listitem"
      className="flex items-center gap-4 border-b border-[var(--surface-line)] px-4 py-3 last:border-b-0"
    >
      <div
        className={cn(
          'w-12 shrink-0 overflow-hidden rounded-md bg-[var(--surface-hover)]',
          standing.isLive ? '' : 'opacity-50 grayscale',
        )}
      >
        {poster === null || isMissing ? (
          <div className="aspect-[2/3]" />
        ) : (
          <FramedPicture
            src={poster}
            frame={null}
            aspect={POSTER_ASPECT}
            onError={() => {
              setIsMissing(true);
            }}
          />
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-[0.9375rem] font-semibold text-text">{share.title}</span>
        {under === null ? null : (
          <span className="truncate text-[0.8125rem] text-text-muted">{under}</span>
        )}
        <span className="truncate text-xs text-text-muted">
          {[made === null ? null : say('common.madeCreatedAt', { createdAt: made }), opened]
            .filter((part) => part !== null)
            .join(' · ')}
        </span>
        <span className="mt-1 flex min-w-0 items-center gap-2">
          <Badge
            size="sm"
            tone={standing.isLive ? 'success' : standing.canWithdraw ? 'warning' : 'ended'}
          >
            {standing.label}
          </Badge>
          {standing.canWithdraw ? (
            <span className="truncate text-xs text-text-muted">{untilWhen(share)}</span>
          ) : null}
        </span>
      </div>

      {standing.canWithdraw ? (
        <Button
          variant="secondary"
          size="sm"
          aria-label={say('common.withdrawTheLinkToTitle', { title: share.title })}
          onClick={() => {
            onWithdraw(share);
          }}
        >
          {say('common.withdraw')}
          <Icon of={UnlinkIcon} size={14} />
        </Button>
      ) : null}
    </div>
  );
};

ShareRow.displayName = 'ShareRow';

export { ShareRow };
