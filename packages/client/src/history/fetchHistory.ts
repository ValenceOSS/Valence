import { readFromServer } from '@ValenceClient/query/readFromServer';
import { changeOnServer } from '@ValenceClient/query/changeOnServer';
import { say } from '@ValenceI18n/say';
import { ViewingListSchema, ForgottenSchema } from '@ValenceContracts/schemas/Viewing';
import type { Viewing } from '@ValenceContracts/schemas/Viewing';
import { HistorySummarySchema } from '@ValenceContracts/schemas/HistorySummary';
import type { HistorySummary, HistorySummaryRange } from '@ValenceContracts/schemas/HistorySummary';

const A_PAGE = 30;

/**
 * Reads what this profile has watched, most recent first, in pages — a household that has been using
 * Valence for a year has more history than any one request should carry.
 *
 * @param offset - How many viewings to read.
 * @returns The viewings, or none where the request failed.
 */
const fetchHistory = async (offset = 0): Promise<Viewing[]> => {
  return (
    await readFromServer(
      `/api/history?limit=${A_PAGE.toString()}&offset=${offset.toString()}`,
      ViewingListSchema,
    )
  ).viewings;
};

/**
 * Reads what this profile has watched, heard and read over a range, summed up for its profile
 * page.
 *
 * @param range - How far back to sum up: the last week, month or year, or all time.
 * @returns The summary.
 */
const fetchHistorySummary = (range: HistorySummaryRange): Promise<HistorySummary> =>
  readFromServer(`/api/history/summary?range=${range}`, HistorySummarySchema);

/**
 * Forgets one viewing, for somebody removing something from their own history.
 *
 * @param viewingId - The viewing to forget.
 */
const forgetViewing = async (viewingId: string): Promise<boolean> => {
  const response = await fetch(`/api/history/${viewingId}`, { method: 'DELETE' }).catch(() => null);

  return response !== null && response.ok;
};

/**
 * Forgets everything this profile has watched. Only this profile's: history hangs off the profile
 * rather than the account, so one person clearing theirs leaves the rest of the household alone.
 */
const forgetHistory = async (): Promise<number> => {
  const answer = await changeOnServer(
    '/api/history',
    { method: 'DELETE' },
    say('client.history.fetchHistory.yourHistoryCouldNotBeCleared'),
  );

  return ForgottenSchema.parse(answer).forgotten;
};

export { fetchHistory, fetchHistorySummary, forgetViewing, forgetHistory, A_PAGE };
