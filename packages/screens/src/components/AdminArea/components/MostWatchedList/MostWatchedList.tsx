import { BarList } from "@ValenceScreens/components/BarList/BarList";
import { t } from "@ValenceI18n/t";
import { hoursInWords } from "@ValenceCore/functions/hoursInWords";
import type { MostWatchedListProps } from "@ValenceScreens/components/AdminArea/components/MostWatchedList/MostWatchedList.types";

/**
 * The titles watched most over a range, a series counted once for all its episodes, each with a bar
 * as long as its share of the most watched and how long it was watched for.
 *
 * @param titles - The titles, most watched first.
 * @param limit - How many to show.
 */
const MostWatchedList = ({ titles, limit = 10 }: MostWatchedListProps) => (
  <BarList
    label={t("screens.adminArea.mostWatchedList.mostWatched")}
    className="max-h-[14rem]"
    heading={t("common.title")}
    valueHeading={t("screens.importWizard.importReportView.plays")}
    emptyMessage={t("screens.adminArea.mostWatchedList.nothingWasWatched")}
    items={titles.slice(0, limit).map((title) => ({
      id: title.seriesId ?? title.mediaItemId,
      label: title.title,
      value: title.plays,
      ...(title.hours > 0
        ? {
            detail: hoursInWords(title.hours),
          }
        : {}),
    }))}
  />
);

MostWatchedList.displayName = "MostWatchedList";

export { MostWatchedList };
