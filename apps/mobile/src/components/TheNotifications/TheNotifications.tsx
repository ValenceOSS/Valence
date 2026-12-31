import { Screen } from "@ValenceMobile/components/Screen/Screen";
import { ACardHead } from "@ValenceMobile/components/ACardHead/ACardHead";
import { GROUPS_SEE_THROUGH } from "@ValenceMobile/components/AGroup/GROUPS_SEE_THROUGH";
import { ANotificationsList } from "@ValenceMobile/components/TheNotifications/components/ANotificationsList/ANotificationsList";
import type { TheNotificationsProps } from "@ValenceMobile/components/TheNotifications/TheNotifications.types";
import { t } from "@ValenceI18n/t";

/**
 * What the server has told this account, on a card of its own with its name at its head.
 *
 * @param onOpen - Told to open the page a notification is about.
 * @param onJoin - Told to join the watch or listening party a notification asks them into.
 * @param onBack - Told somebody is done with them, or is leaving them to join a party.
 */
const TheNotifications = ({ onOpen, onJoin, onBack }: TheNotificationsProps) => (
  <GROUPS_SEE_THROUGH.Provider value>
    <Screen scrolls title={t("common.notifications")} onBack={onBack}>
      <ACardHead title={t("common.notifications")} />
      <ANotificationsList onOpen={onOpen} onJoin={onJoin} onBack={onBack} />
    </Screen>
  </GROUPS_SEE_THROUGH.Provider>
);

TheNotifications.displayName = "TheNotifications";

export { TheNotifications };
