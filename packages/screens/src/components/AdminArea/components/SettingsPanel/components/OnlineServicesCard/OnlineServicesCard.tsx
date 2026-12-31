import { saveFanartKey } from "@ValenceClient/admin/saveFanartKey";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@ValenceUI/Button";
import { PanelCard } from "@ValenceUI/PanelCard";
import { SettingList } from "@ValenceUI/SettingList";
import { SettingRow } from "@ValenceUI/SettingRow";
import { Switch } from "@ValenceUI/Switch";
import {
  saveAudioDbKey,
  saveLastFmKey,
  saveYouTubeKey,
  saveHardcoverKey,
  saveCatalogueKey,
  saveFetchesCatalogueTrailers,
  saveFetchesMusicDetails,
  saveOmdbKey,
  saveTelemetryEnabled,
  saveUsesPushRelay,
} from "@ValenceClient/admin/fetchAdmin";
import { adminQueries } from "@ValenceClient/query/adminQueries";
import { useSavedSetting } from "@ValenceScreens/admin/useSavedSetting";
import { PanelCardInfo } from "@ValenceScreens/components/PanelCardInfo/PanelCardInfo";
import { saveKlipyKey } from "@ValenceClient/admin/saveKlipyKey";
import { ServiceKeyRow } from "@ValenceScreens/components/AdminArea/components/SettingsPanel/components/ServiceKeyRow/ServiceKeyRow";
import { MusicBrainzServerRows } from "@ValenceScreens/components/AdminArea/components/SettingsPanel/components/MusicBrainzServerRows/MusicBrainzServerRows";
import { MUSICBRAINZ_SERVER_DEFAULTS } from "@ValenceContracts/schemas/MusicBrainzServer";
import { TelemetryPreviewDialog } from "@ValenceScreens/components/AdminArea/components/SettingsPanel/components/OnlineServicesCard/components/TelemetryPreviewDialog/TelemetryPreviewDialog";
import { t } from "@ValenceI18n/t";
import type { ReactNode } from "react";
import type { OnlineServicesCardProps } from "@ValenceScreens/components/AdminArea/components/SettingsPanel/components/OnlineServicesCard/OnlineServicesCard.types";

const OMDB_FREE_KEY = "https://www.omdbapi.com/apikey.aspx";

const FANART_FREE_KEY = "https://fanart.tv/get-an-api-key/";

const KLIPY_FREE_KEY = "https://partner.klipy.com/";

/**
 * Everything Valence reaches outside this server, in three groups: the services that need a key, each
 * saying whether one is set, which MusicBrainz server music is looked up on, and the features that go
 * online, each a switch that saves as it is turned. Usage statistics shows exactly what it sends, and says so where the environment forbids
 * sending at all.
 *
 * @param overview - What the server reports about itself.
 */
const OnlineServicesCard = ({ overview }: OnlineServicesCardProps) => {
  const cache = useQueryClient();
  const settings = overview?.settings;
  const [isShowingReport, setIsShowingReport] = useState(false);
  const isTelemetryForbidden = settings?.isTelemetryOffByEnvironment ?? false;

  const reread = () => {
    void cache.invalidateQueries({ queryKey: adminQueries.overview().queryKey });
  };

  const [fetchesTrailers, changeFetchesTrailers] = useSavedSetting(
    settings?.fetchesCatalogueTrailers ?? false,
    saveFetchesCatalogueTrailers,
    {
      done: t("screens.adminArea.settingsPanel.trailerSettingSaved"),
      failed: t("screens.adminArea.settingsPanel.theTrailerSettingCouldNotBe"),
      onSaved: reread,
    },
  );

  const [fetchesMusic, changeFetchesMusic] = useSavedSetting(
    settings?.fetchesMusicDetails ?? false,
    saveFetchesMusicDetails,
    {
      done: t("screens.adminArea.settingsPanel.musicDetailsSettingSaved"),
      failed: t("screens.adminArea.settingsPanel.theMusicDetailsSettingCouldNot"),
      onSaved: reread,
    },
  );

  const [usesPushRelay, changeUsesPushRelay] = useSavedSetting(
    settings?.usesPushRelay ?? false,
    saveUsesPushRelay,
    {
      done: t("screens.adminArea.phoneNotificationsRow.phoneNotificationsSettingSaved"),
      failed: t("screens.adminArea.phoneNotificationsRow.thePhoneNotificationsSettingCouldNotBe"),
      onSaved: reread,
    },
  );

  const [sharesStatistics, changeSharesStatistics] = useSavedSetting(
    settings?.telemetryEnabled ?? true,
    saveTelemetryEnabled,
    {
      done: t("screens.adminArea.usageStatisticsRow.usageStatisticsSettingSaved"),
      failed: t("screens.adminArea.usageStatisticsRow.theUsageStatisticsSettingCouldNotBe"),
      onSaved: reread,
    },
  );

  const about = (title: string, detail: string) => (
    <PanelCardInfo
      label={t("screens.adminArea.statStrip.aboutLabel", { label: title })}
      detail={detail}
      align="start"
    />
  );

  const feature = (
    title: string,
    detail: string,
    description: ReactNode,
    isOn: boolean,
    onToggle: () => void,
    isDisabled = false,
  ) => (
    <SettingRow title={title} info={about(title, detail)} description={description}>
      <Switch label={title} isLabelHidden isOn={isOn} disabled={isDisabled} onToggle={onToggle} />
    </SettingRow>
  );

  return (
    <PanelCard title={t("screens.adminArea.onlineServicesCard.onlineServices")} isFlush>
      <p className="px-5 pt-4 pb-1 font-body text-[0.8125rem] text-text-muted">
        {t("screens.adminArea.onlineServicesCard.everythingValenceConnectsTo")}
      </p>

      <h3 className="px-5 pt-4 text-xs font-medium text-text-muted">
        {t("screens.accountArea.aPIKeys")}
      </h3>
      <SettingList isInset>
        <ServiceKeyRow
          title={t("screens.adminArea.onlineServicesCard.theMovieDatabase")}
          about={t("screens.adminArea.onlineServicesCard.theMovieDatabaseAbout")}
          description={t("screens.adminArea.onlineServicesCard.theMovieDatabaseDetail")}
          isSet={settings?.hasCatalogueKey ?? false}
          save={saveCatalogueKey}
          done={t("screens.adminArea.settingsPanel.catalogueKeySaved")}
          failed={t("screens.adminArea.settingsPanel.theCatalogueKeyCouldNotBe")}
          onSaved={reread}
        />

        <ServiceKeyRow
          title={t("screens.adminArea.onlineServicesCard.omdb")}
          about={t("screens.adminArea.onlineServicesCard.omdbAbout")}
          description={t("screens.adminArea.onlineServicesCard.omdbDetail")}
          isSet={settings?.hasOmdbKey ?? false}
          freeKeyAt={OMDB_FREE_KEY}
          save={saveOmdbKey}
          done={t("screens.adminArea.settingsPanel.oMDbKeySaved")}
          failed={t("screens.adminArea.settingsPanel.theOMDbKeyCouldNotBe")}
          onSaved={reread}
        />

        <ServiceKeyRow
          title={t("screens.adminArea.onlineServicesCard.fanartTv")}
          about={t("screens.adminArea.onlineServicesCard.fanartTvAbout")}
          description={t("screens.adminArea.onlineServicesCard.fanartTvDetail")}
          isSet={settings?.hasFanartKey ?? false}
          freeKeyAt={FANART_FREE_KEY}
          save={saveFanartKey}
          done={t("screens.adminArea.settingsPanel.fanartTvKeySaved")}
          failed={t("screens.adminArea.settingsPanel.theFanartTvKeyCouldNotBe")}
          onSaved={reread}
        />

        <ServiceKeyRow
          title={t("screens.adminArea.onlineServicesCard.klipy")}
          about={t("screens.adminArea.onlineServicesCard.klipyAbout")}
          description={t("screens.adminArea.onlineServicesCard.klipyDetail")}
          isSet={settings?.hasKlipyKey ?? false}
          freeKeyAt={KLIPY_FREE_KEY}
          save={saveKlipyKey}
          done={t("screens.adminArea.onlineServicesCard.klipyKeySaved")}
          failed={t("screens.adminArea.onlineServicesCard.klipyKeyCouldNotBeSaved")}
          onSaved={reread}
        />

        <ServiceKeyRow
          title={t("common.lastFm")}
          about={t("screens.adminArea.onlineServicesCard.lastFmAbout")}
          description={t("screens.adminArea.onlineServicesCard.lastFmDetail")}
          isSet={settings?.hasLastFmKey ?? false}
          save={saveLastFmKey}
          done={t("screens.adminArea.onlineServicesCard.lastFmKeySaved")}
          failed={t("screens.adminArea.onlineServicesCard.lastFmKeyCouldNotBeSaved")}
          onSaved={reread}
        />

        <ServiceKeyRow
          title={t("screens.adminArea.onlineServicesCard.youTube")}
          about={t("screens.adminArea.onlineServicesCard.youTubeAbout")}
          description={t("screens.adminArea.onlineServicesCard.youTubeDetail")}
          isSet={settings?.hasYouTubeKey ?? false}
          save={saveYouTubeKey}
          done={t("screens.adminArea.onlineServicesCard.youTubeKeySaved")}
          failed={t("screens.adminArea.onlineServicesCard.youTubeKeyCouldNotBeSaved")}
          onSaved={reread}
        />

        <ServiceKeyRow
          title={t("screens.adminArea.onlineServicesCard.hardcover")}
          about={t("screens.adminArea.onlineServicesCard.hardcoverAbout")}
          description={t("screens.adminArea.onlineServicesCard.hardcoverDetail")}
          isSet={settings?.hasHardcoverKey ?? false}
          save={saveHardcoverKey}
          done={t("screens.adminArea.onlineServicesCard.hardcoverKeySaved")}
          failed={t("screens.adminArea.onlineServicesCard.hardcoverKeyCouldNotBeSaved")}
          onSaved={reread}
        />

        <ServiceKeyRow
          title={t("screens.adminArea.onlineServicesCard.theAudioDb")}
          about={t("screens.adminArea.onlineServicesCard.theAudioDbAbout")}
          description={t("screens.adminArea.onlineServicesCard.theAudioDbDetail")}
          isSet={settings?.hasAudioDbKey ?? false}
          save={saveAudioDbKey}
          done={t("screens.adminArea.settingsPanel.theAudioDBKeySaved")}
          failed={t("screens.adminArea.settingsPanel.theTheAudioDBKeyCouldNotBe")}
          onSaved={reread}
        />
      </SettingList>

      <h3 className="border-t border-[var(--surface-line)] px-5 pt-4 text-xs font-medium text-text-muted">
        {t("screens.adminArea.onlineServicesCard.musicBrainz")}
      </h3>
      <SettingList isInset>
        <MusicBrainzServerRows
          server={settings?.musicBrainz ?? MUSICBRAINZ_SERVER_DEFAULTS}
          onSaved={reread}
        />
      </SettingList>

      <h3 className="border-t border-[var(--surface-line)] px-5 pt-4 text-xs font-medium text-text-muted">
        {t("ui.siteNav.features")}
      </h3>
      <SettingList isInset>
        {feature(
          t("screens.adminArea.describeLibraryPart.trailers"),
          t("screens.adminArea.onlineServicesCard.trailersAbout"),
          t("screens.adminArea.onlineServicesCard.trailersDetail"),
          fetchesTrailers,
          () => {
            changeFetchesTrailers(!fetchesTrailers);
          },
        )}

        {feature(
          t("screens.adminArea.onlineServicesCard.musicDetails"),
          t("screens.adminArea.onlineServicesCard.musicDetailsAbout"),
          t("screens.adminArea.onlineServicesCard.musicDetailsDetail"),
          fetchesMusic,
          () => {
            changeFetchesMusic(!fetchesMusic);
          },
        )}

        {feature(
          t("screens.adminArea.phoneNotificationsRow.phoneNotifications"),
          t("screens.adminArea.onlineServicesCard.phoneNotificationsAbout"),
          t("screens.adminArea.onlineServicesCard.phoneNotificationsDetail"),
          usesPushRelay,
          () => {
            changeUsesPushRelay(!usesPushRelay);
          },
        )}

        {feature(
          t("screens.adminArea.onlineServicesCard.usageStatistics"),
          t("screens.adminArea.onlineServicesCard.usageStatisticsAbout"),
          isTelemetryForbidden ? (
            t("common.anonymousStatisticsAreTurnedOffByTheEnvironment")
          ) : (
            <>
              {t("screens.adminArea.onlineServicesCard.usageStatisticsDetail")}{" "}
              <Button
                variant="link"
                size="none"
                className="inline text-[0.8125rem] text-text underline"
                onClick={() => {
                  setIsShowingReport(true);
                }}
              >
                {t("screens.adminArea.onlineServicesCard.seeWhatsSent")}
              </Button>
            </>
          ),
          sharesStatistics && !isTelemetryForbidden,
          () => {
            changeSharesStatistics(!sharesStatistics);
          },
          isTelemetryForbidden,
        )}
      </SettingList>

      <TelemetryPreviewDialog
        isOpen={isShowingReport}
        onClose={() => {
          setIsShowingReport(false);
        }}
      />
    </PanelCard>
  );
};

OnlineServicesCard.displayName = "OnlineServicesCard";

export { OnlineServicesCard };
