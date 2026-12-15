import type { Notification } from '@ValenceContracts/schemas/Notification';

type NotificationPictureProps = {
  notification: Pick<Notification, 'event' | 'title' | 'link' | 'picture'>;
  isUnread: boolean;
};

export type { NotificationPictureProps };
