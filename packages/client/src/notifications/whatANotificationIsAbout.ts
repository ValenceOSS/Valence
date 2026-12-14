import { whereANotificationLeads } from '@ValenceClient/notifications/whereANotificationLeads';
import type { Notification } from '@ValenceContracts/schemas/Notification';

type NotificationSubject = 'music' | 'film' | 'show' | 'book';

const ABOUT_MUSIC = new Set(['server.notifications.summariseNewMedia.somethingNewToListenTo']);

const ABOUT_AN_EPISODE = new Set(['server.notifications.noticesOfNewMedia.newEpisodeOfShow']);

/**
 * What kind of thing a notification is about, so it can be marked with the library it went into: an
 * album or playlist is music, a programme or one of its episodes a show, a book a book, and any
 * other title a film. A notice naming several things leads nowhere, so its words say whether it was
 * all music; one about a mix of things is about no one kind.
 *
 * @param notification - What was said, and where it leads.
 * @returns The kind, or nothing where it is about no one kind.
 */
const whatANotificationIsAbout = (
  notification: Pick<Notification, 'title' | 'link'>,
): NotificationSubject | null => {
  const leads = whereANotificationLeads(notification.link);
  const code = notification.title.code ?? '';

  switch (leads?.kind) {
    case 'album':
    case 'playlist':
      return 'music';
    case 'series':
      return 'show';
    case 'book':
      return 'book';
    case 'title':
      return ABOUT_AN_EPISODE.has(code) ? 'show' : 'film';
    case undefined:
      return ABOUT_MUSIC.has(code) ? 'music' : null;
  }
};

export type { NotificationSubject };

export { whatANotificationIsAbout };
