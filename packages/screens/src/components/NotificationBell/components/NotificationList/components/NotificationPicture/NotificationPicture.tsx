import { useState } from 'react';
import {
  BookOpen as BookOpenIcon,
  CircleCheck as CircleCheckIcon,
  Download as DownloadIcon,
  Film as FilmIcon,
  Headphones as HeadphonesIcon,
  Lock as LockIcon,
  MusicNote as MusicNoteIcon,
  Sparkles as SparklesIcon,
  Tv as TvIcon,
  Unlink as UnlinkIcon,
  Users as UsersIcon,
} from '@keyline-icons/react/fill';
import { cn } from '@ValenceUI/cn';
import { FramedPicture } from '@ValenceUI/FramedPicture';
import { Icon } from '@ValenceUI/Icon';
import type { IconGlyph } from '@ValenceUI/Icon.types';
import { artworkOfANotification } from '@ValenceClient/notifications/artworkOfANotification';
import { whatANotificationIsAbout } from '@ValenceClient/notifications/whatANotificationIsAbout';
import type { NotificationSubject } from '@ValenceClient/notifications/whatANotificationIsAbout';
import type { NotificationEvent } from '@ValenceContracts/schemas/Notification';
import type { NotificationPictureProps } from './NotificationPicture.types';

const EVENT_ICONS: Readonly<Record<NotificationEvent, IconGlyph>> = {
  'media.added': FilmIcon,
  'party.invited': UsersIcon,
  'sharing.withdrawn': UnlinkIcon,
  'requests.available': CircleCheckIcon,
  'downloads.ready': DownloadIcon,
  'requests.albumsFound': MusicNoteIcon,
  'plugins.message': SparklesIcon,
  'profiles.pinLocked': LockIcon,
};

const LIBRARY_ICONS: Readonly<Record<NotificationSubject, IconGlyph>> = {
  film: FilmIcon,
  show: TvIcon,
  music: HeadphonesIcon,
  book: BookOpenIcon,
};

const MARKED_BY_LIBRARY = new Set<NotificationEvent>(['media.added', 'requests.available']);

const POSTER_ASPECT = 2 / 3;

/**
 * What a notification is shown with at the start of its row: the poster or cover of what it opens,
 * or, where it has none or the picture cannot be read, a mark for the library it went into, or
 * failing that for the kind of news it is, brighter while it is unread.
 *
 * @param notification - What was said, and where it leads.
 * @param isUnread - Whether it is still unread.
 */
const NotificationPicture = ({ notification, isUnread }: NotificationPictureProps) => {
  const [isMissing, setIsMissing] = useState(false);
  const artwork = artworkOfANotification(notification);
  const about = MARKED_BY_LIBRARY.has(notification.event)
    ? whatANotificationIsAbout(notification)
    : null;

  if (artwork !== null && !isMissing) {
    return (
      <span
        className={cn(
          'w-9 shrink-0 overflow-hidden rounded-md bg-[var(--surface-hover)]',
          isUnread ? '' : 'opacity-70',
        )}
      >
        <FramedPicture
          src={artwork.url}
          frame={null}
          aspect={artwork.shape === 'square' ? 1 : POSTER_ASPECT}
          onError={() => {
            setIsMissing(true);
          }}
        />
      </span>
    );
  }

  return (
    <span
      className={cn(
        'flex size-9 shrink-0 items-center justify-center rounded-[0.625rem] border border-[var(--surface-line)]',
        isUnread
          ? 'bg-[var(--surface-active)] text-text'
          : 'bg-[var(--surface-hover)] text-text-muted',
      )}
    >
      <Icon
        of={about === null ? EVENT_ICONS[notification.event] : LIBRARY_ICONS[about]}
        size={16}
      />
    </span>
  );
};

NotificationPicture.displayName = 'NotificationPicture';

export { NotificationPicture };
