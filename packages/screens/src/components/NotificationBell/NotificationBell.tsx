import { Inbox } from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Popover } from "@ValenceLabs/core/components/Popover/Popover";
import { NotificationList } from "@ValenceScreens/components/NotificationBell/components/NotificationList/NotificationList";
import type { NotificationBellProps } from "@ValenceScreens/components/NotificationBell/NotificationBell.types";
import { t } from "@ValenceI18n/t";

const COUNTED_UP_TO = 9;

/**
 * The bell in the dock and the list behind it, on one card: what has happened, sorted under the day
 * it arrived, with only what has not been read a tab away, each with a mark for what kind of thing
 * happened, and the switch for having them pushed to this device even when the application is
 * closed.
 *
 * @param notifications - What to show, newest first.
 * @param unread - How many have not been read, for the count on the bell.
 * @param push - Whether push is on for this device, and how to change it.
 * @param onOpen - Told when the list was opened.
 * @param onRead - Told which notification was opened, which takes it off the bell.
 * @param onReadAll - Told to mark everything read.
 * @param onClearAll - Told to take everything off the bell, which is different from having read it.
 * @param onFollow - Told where a notification leads, when one is pressed.
 * @param isInTheWindowBar - Whether it sits in the desktop's window bar, where it is an inbox the
 *   size of the bar's other icons rather than the dock's bell.
 */
const NotificationBell = ({
  notifications,
  unread,
  push,
  onOpen,
  onRead,
  onReadAll,
  onClearAll,
  onFollow,
  isInTheWindowBar = false,
}: NotificationBellProps) => (
  <Popover
    label={t("common.notifications")}
    side="bottom"
    align="center"
    padding="none"
    className="w-[26rem] max-w-[min(26rem,calc(100vw-24px))]"
    onOpenChange={(isOpen) => {
      if (isOpen) {
        onOpen();
      }
    }}
    trigger={
      <Button
        variant="ghost"
        size={isInTheWindowBar ? "xs" : "md"}
        icon={Inbox}
        label={t("common.notifications")}
        count={unread}
        countMax={COUNTED_UP_TO}
        countLabel={t("desktop.main.showTheUnreadCount.countUnread", { count: unread })}
      />
    }
  >
    <NotificationList
      notifications={notifications}
      unread={unread}
      {...(push === undefined ? {} : { push })}
      onRead={onRead}
      onReadAll={onReadAll}
      onClearAll={onClearAll}
      onFollow={onFollow}
    />
  </Popover>
);

NotificationBell.displayName = "NotificationBell";

export { NotificationBell };
