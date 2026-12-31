import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { failed } from "@ValenceLabs/core/components/Toast/failed";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { List } from "@ValenceLabs/core/components/List/List";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { Switch } from "@ValenceLabs/core/components/Switch/Switch";
import { chooseNotificationPreference } from "@ValenceClient/notifications/chooseNotificationPreference";
import { notificationQueries } from "@ValenceClient/query/notificationQueries";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { useMayRequest } from "@ValenceClient/requests/useMayRequest";
import type { NotificationEvent } from "@ValenceContracts/schemas/Notification";
import type { NotificationKindsProps } from "@ValenceScreens/components/AccountArea/components/NotificationKinds/NotificationKinds.types";
import { t } from "@ValenceI18n/t";

const KINDS: readonly {
  event: NotificationEvent;
  title: string;
  detail: string;
  isForAsking?: true;
  isForTheOwner?: true;
}[] = [
  {
    event: "media.added",
    title: t("screens.accountArea.notificationKinds.newInTheLibrary"),
    detail: t("screens.accountArea.notificationKinds.newInTheLibraryDetail"),
  },
  {
    event: "requests.available",
    title: t("screens.accountArea.notificationKinds.requestsReady"),
    detail: t("screens.accountArea.notificationKinds.requestsReadyDetail"),
    isForAsking: true,
  },
  {
    event: "requests.albumsFound",
    title: t("screens.accountArea.notificationKinds.albumsFound"),
    detail: t("screens.accountArea.notificationKinds.albumsFoundDetail"),
    isForAsking: true,
  },
  {
    event: "downloads.ready",
    title: t("screens.accountArea.notificationKinds.downloadsReady"),
    detail: t("screens.accountArea.notificationKinds.downloadsReadyDetail"),
  },
  {
    event: "party.invited",
    title: t("screens.accountArea.notificationKinds.watchPartyInvites"),
    detail: t("screens.accountArea.notificationKinds.watchPartyInvitesDetail"),
  },
  {
    event: "sharing.withdrawn",
    title: t("screens.accountArea.notificationKinds.shareLinksRevoked"),
    detail: t("screens.accountArea.notificationKinds.shareLinksRevokedDetail"),
  },
  {
    event: "plugins.message",
    title: t("screens.accountArea.notificationKinds.fromPlugins"),
    detail: t("screens.accountArea.notificationKinds.fromPluginsDetail"),
  },
  {
    event: "profiles.pinLocked",
    title: t("screens.accountArea.notificationKinds.wrongPins"),
    detail: t("screens.accountArea.notificationKinds.wrongPinsDetail"),
    isForTheOwner: true,
  },
];

/**
 * The kinds of notification somebody can be told about, each with a switch, kept on the server for
 * their whole account: turning one off stops it reaching their inbox, this computer's notices and
 * every phone and browser it would have woken. Kinds about requesting are left out for whoever may
 * not request, and wrong PINs for anybody but the account's owner, the only one told of them. A
 * switch moves at once and goes back, with a word, where the server would not keep it. Dimmed, the
 * switches are shown but cannot be moved.
 *
 * @param isDimmed - Whether to dim them, as where what they would choose among is turned off.
 */
const NotificationKinds = ({ isDimmed = false }: NotificationKindsProps) => {
  const cache = useQueryClient();
  const settings = useQuery(notificationQueries.settings());
  const watching = useQuery(profileQueries.watching());
  const mayRequest = useMayRequest();
  const isOwner = watching.data?.isOwner ?? false;
  const shown = KINDS.filter(
    (kind) => (kind.isForAsking !== true || mayRequest) && (kind.isForTheOwner !== true || isOwner),
  );

  const choose = (event: NotificationEvent, isOn: boolean) => {
    const key = notificationQueries.settings().queryKey;
    const before = cache.getQueryData(key);
    const was = before?.preferences.find((one) => one.event === event);

    if (before === undefined || was === undefined) {
      return;
    }

    cache.setQueryData(key, {
      ...before,
      preferences: before.preferences.map((one) =>
        one.event === event ? { ...one, inApp: isOn, push: isOn } : one,
      ),
    });

    void chooseNotificationPreference({ event, inApp: isOn, push: isOn }).then((isKept) => {
      if (isKept) {
        return;
      }

      const now = cache.getQueryData(key);

      if (now !== undefined) {
        cache.setQueryData(key, {
          ...now,
          preferences: now.preferences.map((one) => (one.event === event ? was : one)),
        });
      }

      failed(t("screens.accountArea.notificationKinds.couldNotSave"));
    });
  };

  return (
    <Card title={t("screens.accountArea.notificationKinds.whatYouAreToldAbout")}>
      {settings.isError ? (
        <ErrorState
          title={t("common.thatCouldNotBeRead")}
          onTryAgain={() => {
            void settings.refetch();
          }}
        />
      ) : settings.data === undefined ? (
        <Spinner
          center="area"
          label={t("screens.accountArea.notificationKinds.whatYouAreToldAbout")}
          size="sm"
        />
      ) : (
        <List className={isDimmed ? "opacity-50" : ""}>
          {shown.map((kind) => {
            const chosen = settings.data.preferences.find((one) => one.event === kind.event);
            const isOn = chosen === undefined || chosen.inApp;

            return (
              <ListRow key={kind.event} title={kind.title} description={kind.detail}>
                <Switch
                  label={kind.title}
                  hideLabel
                  checked={isOn}
                  disabled={isDimmed}
                  onCheckedChange={() => {
                    choose(kind.event, !isOn);
                  }}
                />
              </ListRow>
            );
          })}
        </List>
      )}
    </Card>
  );
};

NotificationKinds.displayName = "NotificationKinds";

export { NotificationKinds };
