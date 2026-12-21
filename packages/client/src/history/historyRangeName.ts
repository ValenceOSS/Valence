import type { HistorySummaryRange } from '@ValenceContracts/schemas/HistorySummary';
import { say } from '@ValenceI18n/say';

/**
 * Names a stretch of time a profile's statistics can be read over, as the choice of them says it.
 *
 * @param range - The stretch of time.
 * @returns Its name.
 */
const historyRangeName = (range: HistorySummaryRange): string =>
  ({
    week: say('client.admin.logRanges.last7Days'),
    month: say('screens.adminArea.statisticsRangeChoice.last30Days'),
    year: say('screens.adminArea.statisticsRangeChoice.lastYear'),
    all: say('screens.accountArea.allTime'),
  })[range];

export { historyRangeName };
