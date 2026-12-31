import { useQueryClient } from "@tanstack/react-query";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { List } from "@ValenceLabs/core/components/List/List";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { Switch } from "@ValenceLabs/core/components/Switch/Switch";
import { savePlaysCatalogueTrailers, saveShowsCalendar } from "@ValenceClient/admin/fetchAdmin";
import { aboutQueries } from "@ValenceClient/query/aboutQueries";
import { adminQueries } from "@ValenceClient/query/adminQueries";
import { useSavedSetting } from "@ValenceScreens/admin/useSavedSetting";
import { PanelCardInfo } from "@ValenceScreens/components/PanelCardInfo/PanelCardInfo";
import { t } from "@ValenceI18n/t";
import type { RequestPageCardProps } from "@ValenceScreens/components/AdminArea/components/RequestPageCard/RequestPageCard.types";

/**
 * How a title's request page looks: whether a muted trailer plays behind it, which needs trailers
 * turned on in the online services and says so while they are off — and whether the release
 * Calendar is offered beside Discover, which is off until an administrator turns it on.
 *
 * @param overview - What the server reports about itself.
 */
const RequestPageCard = ({ overview }: RequestPageCardProps) => {
  const cache = useQueryClient();
  const canPlay = overview?.settings.fetchesCatalogueTrailers ?? false;
  const title = t("screens.adminArea.requestPageCard.backgroundTrailers");

  const [plays, changePlays] = useSavedSetting(
    overview?.settings.playsCatalogueTrailers ?? false,
    savePlaysCatalogueTrailers,
    {
      done: t("screens.adminArea.settingsPanel.trailerPlayingSettingSaved"),
      failed: t("screens.adminArea.settingsPanel.theTrailerPlayingSettingCouldNotBe"),
      onSaved: () => {
        void cache.invalidateQueries({ queryKey: adminQueries.overview().queryKey });
      },
    },
  );

  const calendarTitle = t("common.calendar");
  const [showsCalendar, changeShowsCalendar] = useSavedSetting(
    overview?.settings.showsCalendar ?? false,
    saveShowsCalendar,
    {
      done: t("screens.adminArea.requestPageCard.calendarSettingSaved"),
      failed: t("screens.adminArea.requestPageCard.theCalendarSettingCouldNotBeSaved"),
      onSaved: () => {
        void cache.invalidateQueries({ queryKey: adminQueries.overview().queryKey });
        void cache.invalidateQueries({ queryKey: aboutQueries.server().queryKey });
      },
    },
  );

  return (
    <Card title={t("screens.adminArea.requestPageCard.requestPage")} padding="none">
      <List inset>
        <ListRow
          title={title}
          info={
            <PanelCardInfo
              label={t("screens.adminArea.statStrip.aboutLabel", { label: title })}
              detail={t("screens.adminArea.requestPageCard.backgroundTrailersAbout")}
              align="start"
            />
          }
          description={
            canPlay
              ? t("screens.adminArea.requestPageCard.backgroundTrailersDetail")
              : t("screens.adminArea.requestPageCard.needsTrailersTurnedOn")
          }
        >
          <Switch
            label={title}
            hideLabel
            checked={plays && canPlay}
            disabled={!canPlay}
            onCheckedChange={() => {
              changePlays(!plays);
            }}
          />
        </ListRow>

        <ListRow
          title={calendarTitle}
          description={t("screens.adminArea.requestPageCard.calendarDetail")}
        >
          <Switch
            label={calendarTitle}
            hideLabel
            checked={showsCalendar}
            onCheckedChange={() => {
              changeShowsCalendar(!showsCalendar);
            }}
          />
        </ListRow>
      </List>
    </Card>
  );
};

RequestPageCard.displayName = "RequestPageCard";

export { RequestPageCard };
