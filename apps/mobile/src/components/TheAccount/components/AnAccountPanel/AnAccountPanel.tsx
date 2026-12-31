import { Alert } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { pluginQueries } from "@ValenceClient/query/pluginQueries";
import { usePluginWithdrawn } from "@ValenceClient/plugins/usePluginWithdrawn";
import { saidWhenWithdrawn } from "@ValenceClient/plugins/saidWhenWithdrawn";
import { TheProfiles } from "@ValenceMobile/components/TheAccount/components/TheProfiles/TheProfiles";
import { TheProfileTitles } from "@ValenceMobile/components/TheAccount/components/TheProfileTitles/TheProfileTitles";
import { TheParentalControls } from "@ValenceMobile/components/TheAccount/components/TheParentalControls/TheParentalControls";
import { TheScreenTime } from "@ValenceMobile/components/TheAccount/components/TheScreenTime/TheScreenTime";
import { TheManagedProfile } from "@ValenceMobile/components/TheAccount/components/TheManagedProfile/TheManagedProfile";
import { TheDevices } from "@ValenceMobile/components/TheAccount/components/TheDevices/TheDevices";
import { TheDevice } from "@ValenceMobile/components/TheAccount/components/TheDevice/TheDevice";
import { SignInATelevision } from "@ValenceMobile/components/TheAccount/components/TheDevices/components/SignInATelevision/SignInATelevision";
import { TheHidden } from "@ValenceMobile/components/TheAccount/components/TheHidden/TheHidden";
import { TheHiddenKind } from "@ValenceMobile/components/TheAccount/components/TheHiddenKind/TheHiddenKind";
import { LibraryKindSchema } from "@ValenceContracts/schemas/Library";
import { TheHomeChoices } from "@ValenceMobile/components/TheAccount/components/TheHomeChoices/TheHomeChoices";
import { TheHistory } from "@ValenceMobile/components/TheAccount/components/TheHistory/TheHistory";
import { TheShares } from "@ValenceMobile/components/TheAccount/components/TheShares/TheShares";
import { TheApiKeys } from "@ValenceMobile/components/TheAccount/components/TheApiKeys/TheApiKeys";
import { AnAppPasswordPlugin } from "@ValenceMobile/components/TheAccount/components/AnAppPasswordPlugin/AnAppPasswordPlugin";
import { ThePasskeys } from "@ValenceMobile/components/TheAccount/components/ThePasskeys/ThePasskeys";
import { TheTwoFactor } from "@ValenceMobile/components/TheAccount/components/TheTwoFactor/TheTwoFactor";
import { TheSecurity } from "@ValenceMobile/components/TheAccount/components/TheSecurity/TheSecurity";
import { TheProfile } from "@ValenceMobile/components/TheAccount/components/TheProfile/TheProfile";
import { TheSeasonalRows } from "@ValenceMobile/components/TheAccount/components/TheSeasonalRows/TheSeasonalRows";
import { TheWhileWatching } from "@ValenceMobile/components/TheAccount/components/TheWhileWatching/TheWhileWatching";
import { AThemeChoice } from "@ValenceMobile/components/AThemeChoice/AThemeChoice";
import { ALanguageChoice } from "@ValenceMobile/components/ALanguageChoice/ALanguageChoice";
import { APluginPage } from "@ValenceMobile/components/APluginPage/APluginPage";
import { pluginPageOf } from "@ValenceMobile/plugins/pluginPageOf";
import type { AnAccountPanelProps } from "@ValenceMobile/components/TheAccount/components/AnAccountPanel/AnAccountPanel.types";
import { t } from "@ValenceI18n/t";

/**
 * What one part of the account holds, wherever it is drawn: its security and keys, the devices
 * signed in, the history, how the app looks on this phone, how playback behaves, what shows on the
 * home page, what is hidden, the share links, who the profile is, or a plugin's page. A plugin's
 * page goes back by itself, saying why, when an administrator turns the plugin off or removes it
 * while it is open.
 *
 * @param panel - Which part, by its panel id.
 * @param onBack - Told to go back, where a plugin's page is taken away or a profile is removed.
 * @param onOpen - Told to open a part further in, as one of the account's profiles.
 * @param onWatch - Told to play something from the history, and from where.
 * @param onRead - Told to open a book from the history.
 */
const AnAccountPanel = ({ panel, onBack, onOpen, onWatch, onRead }: AnAccountPanelProps) => {
  const [kind, profileId, part] = panel.split(":");
  const hiddenKind = LibraryKindSchema.safeParse(profileId);
  const pluginPage = pluginPageOf(panel);
  const contributions = useQuery(pluginQueries.contributions());
  const pluginName =
    contributions.data?.pages.find((page) => page.pluginId === pluginPage?.pluginId)?.pluginName ??
    t("common.thatPlugin");
  const appPluginName = (pluginId: string) =>
    contributions.data?.apps.find((app) => app.pluginId === pluginId)?.pluginName ??
    t("common.thatPlugin");

  usePluginWithdrawn(pluginPage?.pluginId ?? null, (change) => {
    onBack();
    Alert.alert(saidWhenWithdrawn(pluginName, change.change));
  });

  return pluginPage !== null ? (
    <APluginPage key={panel} pluginId={pluginPage.pluginId} pageId={pluginPage.pageId} />
  ) : panel === "security" ? (
    <TheSecurity
      onOpen={(next) => {
        onOpen(`security:${next}`);
      }}
    />
  ) : panel === "security:twoFactor" ? (
    <TheTwoFactor />
  ) : panel === "security:passkeys" ? (
    <ThePasskeys />
  ) : panel === "security:apiKeys" ? (
    <TheApiKeys />
  ) : kind === "security" && profileId === "appPasswords" && part !== undefined ? (
    <AnAppPasswordPlugin key={part} pluginId={part} pluginName={appPluginName(part)} />
  ) : panel === "profiles" ? (
    <TheProfiles
      onOpen={(chosen) => {
        onOpen(`profile:${chosen}`);
      }}
    />
  ) : kind === "profile" && profileId !== undefined && part === "controls" ? (
    <TheParentalControls
      key={profileId}
      profileId={profileId}
      onOpen={(next) => {
        onOpen(`profile:${profileId}:${next}`);
      }}
    />
  ) : kind === "profile" && profileId !== undefined && part === "screenTime" ? (
    <TheScreenTime key={profileId} profileId={profileId} />
  ) : kind === "profile" &&
    profileId !== undefined &&
    (part === "blocked" || part === "allowed") ? (
    <TheProfileTitles
      key={`${profileId}:${part}`}
      profileId={profileId}
      effect={part === "blocked" ? "deny" : "allow"}
    />
  ) : kind === "profile" && profileId !== undefined ? (
    <TheManagedProfile
      key={profileId}
      profileId={profileId}
      onGone={onBack}
      onOpen={(next) => {
        onOpen(`profile:${profileId}:${next}`);
      }}
    />
  ) : panel === "devices" ? (
    <TheDevices
      onOpen={(next) => {
        onOpen(`devices:${next}`);
      }}
    />
  ) : panel === "devices:television" ? (
    <SignInATelevision />
  ) : kind === "devices" && profileId !== undefined ? (
    <TheDevice key={profileId} deviceId={profileId} onGone={onBack} />
  ) : panel === "history" ? (
    <TheHistory onWatch={onWatch} onRead={onRead} />
  ) : panel === "appearance" ? (
    <>
      <AThemeChoice />
      <ALanguageChoice />
    </>
  ) : panel === "playback" ? (
    <TheWhileWatching />
  ) : panel === "home" ? (
    <>
      <TheSeasonalRows />
      <TheHomeChoices />
    </>
  ) : panel === "hidden" ? (
    <TheHidden
      onOpen={(next) => {
        onOpen(`hidden:${next}`);
      }}
    />
  ) : kind === "hidden" && hiddenKind.success ? (
    <TheHiddenKind key={hiddenKind.data} kind={hiddenKind.data} />
  ) : panel === "shares" ? (
    <TheShares />
  ) : (
    <TheProfile />
  );
};

AnAccountPanel.displayName = "AnAccountPanel";

export { AnAccountPanel };
