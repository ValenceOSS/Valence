import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Image as ImageIcon, TriangleAlert as TriangleAlertIcon } from "@keyline-icons/react/fill";
import { Button } from "@ValenceUI/Button";
import { Callout } from "@ValenceUI/Callout";
import { FilePicker } from "@ValenceUI/FilePicker";
import { Icon } from "@ValenceUI/Icon";
import { MultiSelectField } from "@ValenceUI/MultiSelectField";
import { PanelCard } from "@ValenceUI/PanelCard";
import { SettingList } from "@ValenceUI/SettingList";
import { SettingRow } from "@ValenceUI/SettingRow";
import { Switch } from "@ValenceUI/Switch";
import { TextField } from "@ValenceUI/TextField";
import {
  removeSplashscreen,
  saveAllowedApps,
  saveShowsProfilesBeforeSignIn,
  saveSplashscreen,
  saveWayInMessage,
} from "@ValenceClient/admin/fetchAdmin";
import { adminQueries } from "@ValenceClient/query/adminQueries";
import { sessionQueries } from "@ValenceClient/query/sessionQueries";
import { EVERY_APP_ALLOWED } from "@ValenceContracts/schemas/AllowedApps";
import { VALENCE_ACCENT } from "@ValenceContracts/schemas/Brand";
import { tellOutcome } from "@ValenceScreens/admin/tellOutcome";
import { useSavedSetting } from "@ValenceScreens/admin/useSavedSetting";
import { ColourChoice } from "@ValenceScreens/components/ColourChoice/ColourChoice";
import { readOrigin } from "@ValenceCore/network/readOrigin";
import { TrustedOriginsDialog } from "@ValenceScreens/components/AdminArea/components/SettingsPanel/components/SignInCard/components/TrustedOriginsDialog/TrustedOriginsDialog";
import { PanelCardInfo } from "@ValenceScreens/components/PanelCardInfo/PanelCardInfo";
import { t } from "@ValenceI18n/t";
import type { AllowedApps } from "@ValenceContracts/schemas/AllowedApps";
import type { SignInCardProps } from "@ValenceScreens/components/AdminArea/components/SettingsPanel/components/SignInCard/SignInCard.types";

const SPLASHSCREEN_TYPES = "image/jpeg,image/png,image/webp,image/avif,image/gif";

const TYPING_SETTLES_MS = 700;

const APPS = [
  { id: "web", label: t("screens.adminArea.settingsPanel.theWeb"), isLocked: true },
  { id: "desktop", label: t("screens.adminArea.signInCard.desktop") },
  { id: "phone", label: t("phone.platform.describeThisPhone.aPhone") },
  { id: "tv", label: t("screens.adminArea.signInCard.tv") },
];

/**
 * Says which apps are allowed as the ids the apps field lists, the web always among them.
 *
 * @param allowed - Which apps people may sign in with.
 * @returns The ids chosen.
 */
const chosenOf = (allowed: AllowedApps): string[] => [
  "web",
  ...(allowed.desktop ? ["desktop"] : []),
  ...(allowed.phone ? ["phone"] : []),
  ...(allowed.tv ? ["tv"] : []),
];

/**
 * The screen people sign in from: whether it lists everyone's profile, the picture behind it, a
 * message under "Who's watching?", which apps may sign in at all, the addresses sign-ins are
 * accepted from, and a warning where sign-in is not over HTTPS. Each saves as it is changed.
 *
 * @param overview - What the server reports about itself.
 */
const SignInCard = ({ overview }: SignInCardProps) => {
  const cache = useQueryClient();
  const settings = overview?.settings;
  const [splashscreen, setSplashscreen] = useState<{ was: string | null; now: string | null }>({
    was: settings?.splashscreen ?? null,
    now: settings?.splashscreen ?? null,
  });
  const [problem, setProblem] = useState<string | null>(null);
  const [isChanging, setIsChanging] = useState(false);
  const [isEditingAddresses, setIsEditingAddresses] = useState(false);
  const configuredOrigins = settings?.configuredOrigins ?? [];
  const trustedOrigins = settings?.trustedOrigins ?? [];
  const everyAddress = [...new Set([...configuredOrigins, ...trustedOrigins])];
  const picture =
    splashscreen.was === (settings?.splashscreen ?? null)
      ? splashscreen.now
      : (settings?.splashscreen ?? null);

  const reread = () => {
    void cache.invalidateQueries({ queryKey: adminQueries.overview().queryKey });
    void cache.invalidateQueries({ queryKey: sessionQueries.wayIn().queryKey });
  };

  const [showsFaces, changeShowsFaces] = useSavedSetting(
    settings?.showsProfilesBeforeSignIn ?? true,
    saveShowsProfilesBeforeSignIn,
    {
      done: t("screens.adminArea.settingsPanel.signInScreenSaved"),
      failed: t("screens.adminArea.settingsPanel.theSignInScreenCouldNot"),
      onSaved: reread,
    },
  );

  const [message, changeMessage] = useSavedSetting(
    {
      text: settings?.wayInMessage?.text ?? "",
      colour: settings?.wayInMessage?.colour ?? null,
    },
    (next) =>
      saveWayInMessage(next.text.trim() === "" ? null : { ...next, text: next.text.trim() }),
    {
      done: t("screens.adminArea.wayInMessageRow.messageSaved"),
      failed: t("screens.adminArea.wayInMessageRow.messageCouldNotBeSaved"),
      delayMs: TYPING_SETTLES_MS,
      onSaved: reread,
    },
  );

  const [apps, changeApps] = useSavedSetting(
    settings?.allowedApps ?? EVERY_APP_ALLOWED,
    saveAllowedApps,
    {
      done: t("screens.adminArea.settingsPanel.appsSaved"),
      failed: t("screens.adminArea.settingsPanel.theAppsCouldNotBeSaved"),
      onSaved: reread,
    },
  );

  const choosePicture = (file: File) => {
    setIsChanging(true);
    setProblem(null);

    void saveSplashscreen(file).then((answer) => {
      setIsChanging(false);

      if ("problem" in answer) {
        setProblem(answer.problem);
        tellOutcome("", answer.problem);

        return;
      }

      tellOutcome(t("screens.adminArea.settingsPanel.splashscreenSaved"), null);
      setSplashscreen({ was: settings?.splashscreen ?? null, now: answer.splashscreen });
      reread();
    });
  };

  const removePicture = () => {
    setIsChanging(true);
    setProblem(null);

    void removeSplashscreen().then((removed) => {
      setIsChanging(false);
      tellOutcome(
        t("screens.adminArea.settingsPanel.splashscreenRemoved"),
        removed ? null : t("screens.adminArea.settingsPanel.theSplashscreenCouldNotBeRemoved"),
      );

      if (removed) {
        setSplashscreen({ was: settings?.splashscreen ?? null, now: null });
        reread();

        return;
      }

      setProblem(t("screens.adminArea.settingsPanel.thePictureCouldNotBeRemoved"));
    });
  };

  return (
    <PanelCard title={t("screens.adminArea.signInCard.signInScreen")} isFlush>
      <SettingList isInset>
        <SettingRow
          title={t("screens.adminArea.signInCard.showProfiles")}
          info={
            <PanelCardInfo
              label={t("screens.adminArea.statStrip.aboutLabel", {
                label: t("screens.adminArea.signInCard.showProfiles"),
              })}
              detail={t("screens.adminArea.signInCard.showProfilesAbout")}
              align="start"
            />
          }
          description={t("screens.adminArea.signInCard.showProfilesDetail")}
        >
          <Switch
            label={t("screens.adminArea.signInCard.showProfiles")}
            isLabelHidden
            isOn={showsFaces}
            onToggle={() => {
              changeShowsFaces(!showsFaces);
            }}
          />
        </SettingRow>

        <SettingRow
          title={t("common.background")}
          description={
            problem === null ? (
              t("screens.adminArea.signInCard.backgroundDetail")
            ) : (
              <span role="alert" className="text-danger">
                {problem}
              </span>
            )
          }
        >
          {picture === null ? null : (
            <img src={picture} alt="" className="h-9 w-16 rounded-md object-cover" />
          )}
          {picture === null ? null : (
            <Button variant="ghost" size="sm" disabled={isChanging} onClick={removePicture}>
              {t("common.forget")}
            </Button>
          )}
          <FilePicker
            label={t("common.choose")}
            accept={SPLASHSCREEN_TYPES}
            variant="secondary"
            size="sm"
            isLoading={isChanging}
            onPick={choosePicture}
          >
            <Icon of={ImageIcon} size={15} />
            {picture === null ? t("common.choose") : t("common.replace")}
          </FilePicker>
        </SettingRow>

        <SettingRow
          title={t("screens.adminArea.sessionCard.message")}
          description={t("screens.adminArea.signInCard.messageDetail")}
        >
          <ColourChoice
            label={t("screens.adminArea.signInCard.messageColour")}
            value={message.colour ?? VALENCE_ACCENT}
            isCompact
            onChange={(colour) => {
              changeMessage({ ...message, colour });
            }}
          />
          <TextField
            label={t("screens.adminArea.sessionCard.message")}
            isLabelHidden
            size="sm"
            value={message.text}
            placeholder={t("screens.adminArea.signInCard.welcomeHome")}
            onValueChange={(text) => {
              changeMessage({ ...message, text });
            }}
            className="w-56 max-w-full"
          />
        </SettingRow>

        <SettingRow
          title={t("screens.adminArea.signInCard.apps")}
          info={
            <PanelCardInfo
              label={t("screens.adminArea.statStrip.aboutLabel", {
                label: t("screens.adminArea.signInCard.apps"),
              })}
              detail={t("screens.adminArea.signInCard.appsAbout")}
              align="start"
            />
          }
          description={t("screens.adminArea.signInCard.appsDetail")}
        >
          <MultiSelectField
            label={t("screens.adminArea.signInCard.apps")}
            isLabelHidden
            placeholder={t("screens.adminArea.settingsPanel.theWeb")}
            className="w-56"
            options={APPS}
            value={chosenOf(apps)}
            onChange={(chosen) => {
              changeApps({
                desktop: chosen.includes("desktop"),
                phone: chosen.includes("phone"),
                tv: chosen.includes("tv"),
              });
            }}
          />
        </SettingRow>

        <SettingRow
          title={t("screens.adminArea.signInCard.addresses")}
          info={
            <PanelCardInfo
              label={t("screens.adminArea.statStrip.aboutLabel", {
                label: t("screens.adminArea.signInCard.addresses"),
              })}
              detail={t("screens.adminArea.signInCard.addressesAbout")}
              align="start"
            />
          }
          description={
            everyAddress.length === 0
              ? t("screens.adminArea.signInCard.addressesNone")
              : t("screens.adminArea.signInCard.addressesDetail", {
                  addresses: everyAddress.join(", "),
                })
          }
        >
          <Button
            variant="secondary"
            size="sm"
            disabled={settings === undefined}
            onClick={() => {
              setIsEditingAddresses(true);
            }}
          >
            {t("common.change")}
          </Button>
        </SettingRow>

        {settings?.cookieSecure === false ? (
          <div className="py-4">
            <Callout
              tone="warning"
              icon={TriangleAlertIcon}
              title={t("screens.adminArea.signInCard.signInIsNotOverHttps")}
            >
              {t("screens.adminArea.signInCard.signInIsNotOverHttpsDetail", {
                addresses: everyAddress.join(", "),
              })}
            </Callout>
          </div>
        ) : null}
      </SettingList>

      <TrustedOriginsDialog
        isOpen={isEditingAddresses}
        onClose={() => {
          setIsEditingAddresses(false);
        }}
        onSaved={reread}
        origins={trustedOrigins}
        configuredOrigins={configuredOrigins}
        browserOrigin={readOrigin(window.location.origin)}
      />
    </PanelCard>
  );
};

SignInCard.displayName = "SignInCard";

export { SignInCard };
