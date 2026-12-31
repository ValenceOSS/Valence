import type { HistorySummaryRange } from "@ValenceContracts/schemas/HistorySummary";
import { t } from "@ValenceI18n/t";

/**
 * Names a stretch of time a profile's statistics can be read over, as the choice of them says it.
 *
 * @param range - The stretch of time.
 * @returns Its name.
 */
const historyRangeName = (range: HistorySummaryRange): string =>
  ({
    week: t("client.admin.logRanges.last7Days"),
    month: t("screens.adminArea.statisticsRangeChoice.last30Days"),
    year: t("screens.adminArea.statisticsRangeChoice.lastYear"),
    all: t("screens.accountArea.allTime"),
  })[range];

export { historyRangeName };
