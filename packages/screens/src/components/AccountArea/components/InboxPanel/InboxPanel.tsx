import { NotificationList } from '@ValenceScreens/components/NotificationBell/components/NotificationList/NotificationList';
import { useTheInbox } from '@ValenceScreens/notifications/useTheInbox';

/**
 * Somebody's notifications as a page of their account, the same inbox the bell holds: what has
 * happened, with what has not been read a tab away, and ways to mark it all read or clear it.
 */
const InboxPanel = () => {
  const { notifications, unread, push, onRead, onReadAll, onClearAll, onFollow } = useTheInbox();

  return (
    <NotificationList
      notifications={notifications}
      unread={unread}
      {...(push === undefined ? {} : { push })}
      onRead={onRead}
      onReadAll={onReadAll}
      onClearAll={onClearAll}
      onFollow={onFollow}
      isPage
    />
  );
};

InboxPanel.displayName = 'InboxPanel';

export { InboxPanel };
