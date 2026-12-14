import { bookCoverUrl } from '@ValenceClient/books/fetchBooks';
import { artworkUrl } from '@ValenceClient/library/artworkUrl';
import { albumArtworkUrl } from '@ValenceClient/music/fetchMusic';
import { whereANotificationLeads } from '@ValenceClient/notifications/whereANotificationLeads';
import type { Notification, NotificationPicture } from '@ValenceContracts/schemas/Notification';

/**
 * The picture a notification is shown with, small enough for a row: the poster of the film, or of
 * the programme an episode is of, the cover of the album or the book. The server says what to show;
 * a notification from before it did is shown with what its link opens, and one that opens a
 * programme or nothing at all has none, and is marked instead.
 *
 * @param notification - What the server said to show, and where the notification leads.
 * @returns Where the picture is read from and its shape, or nothing.
 */
const artworkOfANotification = (
  notification: Pick<Notification, 'picture' | 'link'>,
): { url: string; shape: 'poster' | 'square' } | null => {
  const leads = whereANotificationLeads(notification.link);
  const picture: NotificationPicture | null =
    notification.picture ??
    (leads?.kind === 'title'
      ? { kind: 'title', mediaId: leads.mediaId }
      : leads?.kind === 'album'
        ? { kind: 'album', albumId: leads.albumId }
        : leads?.kind === 'book'
          ? { kind: 'book', bookId: leads.bookId }
          : null);

  switch (picture?.kind) {
    case 'title':
      return {
        url: artworkUrl(picture.mediaId, 'poster', { isOfTitle: true, size: 'small' }),
        shape: 'poster',
      };
    case 'book':
      return { url: bookCoverUrl(picture.bookId, 'small'), shape: 'poster' };
    case 'album':
      return { url: albumArtworkUrl(picture.albumId, 'small'), shape: 'square' };
    case undefined:
      return null;
  }
};

export { artworkOfANotification };
