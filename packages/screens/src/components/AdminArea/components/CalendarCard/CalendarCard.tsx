import { useQueryClient } from "@tanstack/react-query";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { List } from "@ValenceLabs/core/components/List/List";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { Switch } from "@ValenceLabs/core/components/Switch/Switch";
import { saveShowsCalendar } from "@ValenceClient/admin/fetchAdmin";
import { aboutQueries } from "@ValenceClient/query/aboutQueries";
import { adminQueries } from "@ValenceClient/query/adminQueries";
import { useSavedSetting } from "@ValenceScreens/admin/useSavedSetting";
import { t } from "@ValenceI18n/t";
import type { CalendarCardProps } from "@ValenceScreens/components/AdminArea/components/CalendarCard/CalendarCard.types";

/**
 * Whether the release Calendar is offered beside Explore, which is off until an administrator
 * turns it on.
 *
 * @param overview - What the server reports about itself.
 */
const CalendarCard = ({ overview }: CalendarCardProps) => {
  const cache = useQueryClient();
  const title = t("common.calendar");
  const [showsCalendar, changeShowsCalendar] = useSavedSetting(
    overview?.settings.showsCalendar ?? false,
    saveShowsCalendar,
    {
      done: t("screens.adminArea.calendarCard.calendarSettingSaved"),
      failed: t("screens.adminArea.calendarCard.theCalendarSettingCouldNotBeSaved"),
      onSaved: () => {
        void cache.invalidateQueries({ queryKey: adminQueries.overview().queryKey });
        void cache.invalidateQueries({ queryKey: aboutQueries.server().queryKey });
      },
    },
  );

  return (
    <Card label={title} padding="none">
      <List inset>
        <ListRow title={title} description={t("screens.adminArea.calendarCard.calendarDetail")}>
          <Switch
            label={title}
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

CalendarCard.displayName = "CalendarCard";

export { CalendarCard };
