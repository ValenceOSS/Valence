import { Inbox } from "@keyline-icons/react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, StyleSheet, View } from "react-native";
import { AGroup } from "@ValenceMobile/components/AGroup/AGroup";
import { ANotification } from "@ValenceMobile/components/TheNotifications/components/ANotification/ANotification";
import {
  clearNotifications,
  markNotificationsRead,
} from "@ValenceClient/notifications/fetchNotifications";
import { notificationQueries } from "@ValenceClient/query/notificationQueries";
import { Button } from "@ValenceMobile/components/Button/Button";
import { Words } from "@ValenceMobile/components/Words/Words";
import { whereANotificationLeads } from "@ValenceClient/notifications/whereANotificationLeads";
import { readPartyInvitation } from "@ValenceClient/party/readPartyInvitation";
import { useWatchingMay } from "@ValenceClient/profiles/useWatchingMay";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { ANothingHere } from "@ValenceMobile/components/ANothingHere/ANothingHere";
import type { ANotificationsListProps } from "@ValenceMobile/components/TheNotifications/components/ANotificationsList/ANotificationsList.types";
import { t } from "@ValenceI18n/t";
import { ASpinner } from "@ValenceMobile/components/ASpinner/ASpinner";

const styles = StyleSheet.create({
  actions: { flexDirection: "row", gap: 10 },
});

/**
 * What the server has told this account, newest first, as the web's bell lists it: rows of one
 * grouped card, each with the poster of what it is about or a mark for its kind of news. Each opens
 * what it is about, where that is something a phone shows, and is read once opened. Everything can
 * be marked read at once, or, asked first, cleared. Invitations to a party are left out for a
 * profile the owner keeps from them.
 *
 * @param onOpen - Told to open the page a notification is about.
 * @param onJoin - Told to join the watch or listening party a notification asks them into.
 * @param onBack - Told somebody is leaving them to join a party.
 */
const ANotificationsList = ({ onOpen, onJoin, onBack }: ANotificationsListProps) => {
  const cache = useQueryClient();
  const colours = useTheColours();
  const inbox = useQuery(notificationQueries.inbox());
  const mayJoinParties = useWatchingMay("mayJoinParties");
  const notifications = (inbox.data?.notifications ?? []).filter(
    (notification) => mayJoinParties || notification.event !== "party.invited",
  );
  const now = new Date();

  const reread = () => cache.invalidateQueries({ queryKey: notificationQueries.key });

  const clearThemAll = () => {
    Alert.alert(
      t("phone.theNotifications.clearEveryNotification"),
      t("phone.theNotifications.theyAreGoneForGood"),
      [
        { text: t("common.keepThem"), style: "cancel" },
        {
          text: t("common.clearAll"),
          style: "destructive",
          onPress: () => {
            void clearNotifications().then(reread);
          },
        },
      ],
    );
  };

  return (
    <>
      {notifications.length === 0 ? null : (
        <View style={styles.actions}>
          <Button
            tone="ghost"
            onPress={() => {
              void markNotificationsRead().then(reread);
            }}
          >
            {t("common.markAllRead")}
          </Button>
          <Button tone="ghost" onPress={clearThemAll}>
            {t("common.clearAll")}
          </Button>
        </View>
      )}

      {inbox.isPending ? <ASpinner colour={colours.textMuted} /> : null}

      {inbox.isError ? <Words tone="danger">{t("common.thoseCouldNotBeRead")}</Words> : null}

      {!inbox.isPending && notifications.length === 0 ? (
        <ANothingHere of={Inbox} title={t("phone.theNotifications.nothingNew")} />
      ) : null}

      {notifications.length === 0 ? null : (
        <AGroup>
          {notifications.map((notification) => {
            const leads = whereANotificationLeads(notification.link);
            const invitation = readPartyInvitation(notification.link);

            return (
              <ANotification
                key={notification.id}
                notification={notification}
                now={now}
                onPress={() => {
                  void clearNotifications(notification.id).then(reread);

                  if (invitation !== null) {
                    onBack();
                    onJoin(invitation);

                    return;
                  }

                  if (leads !== null) {
                    onOpen(leads);
                  }
                }}
              />
            );
          })}
        </AGroup>
      )}
    </>
  );
};

ANotificationsList.displayName = "ANotificationsList";

export { ANotificationsList };
