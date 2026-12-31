import type { WatchingSummary } from "@ValenceContracts/schemas/HistorySummary";
import type { SummedViewing } from "@ValenceServer/history/SummedViewing";

/**
 * Sums up a profile's viewings: the time it spent watching, the films and episodes it finished,
 * and the series it watched any of.
 *
 * @param viewings - What the profile watched, each a viewing or the tally kept of older ones.
 * @returns The summary.
 */
const summariseViewings = (viewings: readonly SummedViewing[]): WatchingSummary => {
  const series = new Set<string>();
  let secondsWatched = 0;
  let filmsFinished = 0;
  let episodesFinished = 0;

  for (const viewing of viewings) {
    secondsWatched += viewing.secondsWatched;

    if (viewing.seriesId !== null) {
      series.add(viewing.seriesId);
    }

    if (viewing.seriesId === null) {
      filmsFinished += viewing.timesFinished;
    } else {
      episodesFinished += viewing.timesFinished;
    }
  }

  return {
    secondsWatched: Math.round(secondsWatched),
    filmsFinished,
    episodesFinished,
    showsWatched: series.size,
  };
};

export { summariseViewings };
