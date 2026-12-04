import { addressToLog } from '@ValenceRequests/indexers/addressToLog';
import { describeNetworkFailure } from '@ValenceRequests/network/describeNetworkFailure';

type Reach<Init> = (url: string, init: Init) => Promise<Response>;

const CONFLICT = 409;

/**
 * Wraps how a service is asked so every request that fails, or is answered with an error, leaves a
 * line in the log: which service, what was asked of it, with any key or password masked, and what
 * came back or was thrown. A 409 is left out: it says what was asked for is already there, as
 * qBittorrent answers a category or a torrent added twice, which is no fault. Indexers, download clients and the arr apps are where an operator's own
 * setup meets this service, so that is where a log line is most often the only clue.
 *
 * @param reach - How the service is asked.
 * @param print - Where a line goes.
 * @param label - What to call the service, such as its name, or nothing to call it by the host
 *   that was asked, as for indexers, which share one way of asking.
 * @returns How to ask it, the same way.
 */
const createLoggedFetch =
  <Init extends { method?: string | undefined }>(
    reach: Reach<Init>,
    print: (line: string) => void,
    label?: string,
  ): Reach<Init> =>
  async (url, init) => {
    const asked = `${(init.method ?? 'GET').toUpperCase()} ${addressToLog(url)}`;
    const who = label ?? URL.parse(url)?.host ?? url;

    try {
      const response = await reach(url, init);

      if (response.status >= 400 && response.status !== CONFLICT) {
        print(`${who}: ${asked} answered ${response.status.toString()}.`);
      }

      return response;
    } catch (error) {
      print(
        `${who}: ${asked} failed: ${error instanceof Error ? describeNetworkFailure(error) : String(error)}.`,
      );

      throw error;
    }
  };

export { createLoggedFetch };
