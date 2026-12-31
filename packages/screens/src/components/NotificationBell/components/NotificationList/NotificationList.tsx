import { useState } from "react";
import { Bell as BellIcon, Bin, CircleCheck } from "@keyline-icons/react/fill";
import { EmptyState } from "@ValenceLabs/core/components/EmptyState/EmptyState";
import { FeedRow } from "@ValenceLabs/core/components/FeedRow/FeedRow";
import { List } from "@ValenceLabs/core/components/List/List";
import { ListHeading } from "@ValenceLabs/core/components/ListHeading/ListHeading";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { Switch } from "@ValenceLabs/core/components/Switch/Switch";
import { Tab } from "@ValenceLabs/core/components/Tab/Tab";
import { TabList } from "@ValenceLabs/core/components/TabList/TabList";
import { Tabs } from "@ValenceLabs/core/components/Tabs/Tabs";
import { cn } from "@ValenceLabs/core/functions/cn";
import { translateMessage } from "@ValenceI18n/translateMessage";
import { t } from "@ValenceI18n/t";
import { PanelCardAction } from "@ValenceScreens/components/PanelCardAction/PanelCardAction";
import { groupByDay } from "@ValenceScreens/components/NotificationBell/groupByDay";
import type { NotificationDay } from "@ValenceScreens/components/NotificationBell/groupByDay";
import { NotificationPicture } from "@ValenceScreens/components/NotificationBell/components/NotificationList/components/NotificationPicture/NotificationPicture";
import { describeSince } from "@ValenceScreens/components/AdminArea/describeSince";
import { useTicking } from "@ValenceScreens/clock/useTicking";
import { A_CAPTION_AGES_EVERY } from "@ValenceScreens/clock/A_CAPTION_AGES_EVERY";
import type { NotificationListProps } from "@ValenceScreens/components/NotificationBell/components/NotificationList/NotificationList.types";

const DAY_NAMES: Record<NotificationDay, string> = {
  today: t("common.today"),
  yesterday: t("client.history.describeWhen.yesterday"),
  earlier: t("screens.collectionDialog.earlier"),
};

/**
 * The list behind the bell, on one card: what has happened, sorted under the day it arrived, with
 * only what has not been read a tab away, each with the poster or cover of what it is about or a mark for it, and the
 * switch for having them pushed to this device even when the application is closed.
 *
 * @param notifications - What to show, newest first.
 * @param unread - How many have not been read.
 * @param push - Whether push is on for this device, and how to change it.
 * @param onRead - Told which notification was opened, which takes it off the bell.
 * @param onReadAll - Told to mark everything read.
 * @param onClearAll - Told to take everything off the bell, which is different from having read it.
 * @param onFollow - Told where a notification leads, when one is pressed.
 * @param isPage - Whether it fills a page of its own, which names it and gives it the room, rather
 *   than hanging under the bell.
 */
const NotificationList = ({
  notifications,
  unread,
  push,
  onRead,
  onReadAll,
  onClearAll,
  onFollow,
  isPage = false,
}: NotificationListProps) => {
  const now = useTicking(A_CAPTION_AGES_EVERY);
  const [showing, setShowing] = useState("all");
  const shown =
    showing === "unread" ? notifications.filter((one) => one.readAt === null) : notifications;

  return (
    <Tabs value={showing} onValueChange={setShowing}>
      <Card
        {...(isPage ? {} : { title: t("common.notifications") })}
        padding="none"
        {...(isPage ? {} : { look: "plain" as const })}
        tabs={
          <TabList label={t("common.notifications")} look="underline" size="sm">
            <Tab value="all">{t("common.all")}</Tab>
            <Tab value="unread">{t("screens.notificationBell.unread")}</Tab>
          </TabList>
        }
        {...(unread === 0 && notifications.length === 0
          ? {}
          : {
              actions: (
                <>
                  {unread === 0 ? null : (
                    <PanelCardAction icon={CircleCheck} onClick={onReadAll}>
                      {t("common.markAllRead")}
                    </PanelCardAction>
                  )}

                  {notifications.length === 0 ? null : (
                    <PanelCardAction icon={Bin} onClick={onClearAll}>
                      {t("common.clearAll")}
                    </PanelCardAction>
                  )}
                </>
              ),
            })}
      >
        {shown.length === 0 ? (
          <EmptyState
            icon={BellIcon}
            title={
              showing === "unread"
                ? t("screens.notificationBell.everythingHasBeenRead")
                : t("screens.notificationBell.nothingYetNewFilmsAndEpisodes")
            }
            size="compact"
          />
        ) : (
          <div className={cn("flex flex-col p-1.5", isPage ? "" : "max-h-96 overflow-y-auto")}>
            {groupByDay(shown, now).map((group) => (
              <section key={group.day} aria-label={DAY_NAMES[group.day]}>
                <ListHeading>{DAY_NAMES[group.day]}</ListHeading>

                <ul>
                  {group.notifications.map((notification) => (
                    <li key={notification.id}>
                      <FeedRow
                        title={translateMessage(notification.title)}
                        detail={translateMessage(notification.body)}
                        when={describeSince(notification.createdAt, now)}
                        media={
                          <NotificationPicture
                            notification={notification}
                            isUnread={notification.readAt === null}
                          />
                        }
                        unread={notification.readAt === null}
                        unreadLabel={t("screens.profileEditor.readProfileForm.new")}
                        onPress={() => {
                          onRead(notification.id);

                          if (notification.link !== null) {
                            onFollow(notification.link);
                          }
                        }}
                      />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}

        {push === undefined ? null : (
          <List inset>
            <ListRow title={t("screens.notificationBell.alsoSendTheseToThisDevice")}>
              <Switch
                label={t("screens.notificationBell.alsoSendTheseToThisDevice")}
                hideLabel
                checked={push.isOn}
                onCheckedChange={push.onToggle}
              />
            </ListRow>
          </List>
        )}
      </Card>
    </Tabs>
  );
};

NotificationList.displayName = "NotificationList";

export { NotificationList };
