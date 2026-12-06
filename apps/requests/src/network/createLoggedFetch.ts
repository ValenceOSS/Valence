import { addressToLog } from '@ValenceRequests/indexers/addressToLog';
import type { FailureLog } from '@ValenceRequests/network/createFailureLog';
import { describeNetworkFailure } from '@ValenceRequests/network/describeNetworkFailure';

type Reach<Init> = (url: string, init: Init) => Promise<Response>;

const CONFLICT = 409;

/**
 * Wraps how a service is asked so a request that fails, or is answered with an error, leaves a
 * line in the log: which service, what was asked of it, with any key or password masked, and what
 * came back or was thrown. A 409 is left out: it says what was asked for is already there, as
 * qBittorrent answers a category or a torrent added twice, which is no fault. Indexers, download
 * clients and the arr apps are where an operator's own setup meets this service, so that is where
 * a log line is most often the only clue. A call that keeps failing the same way is logged once,
 * by the failure log, until it is answered again.
 *
 * @param reach - How the service is asked.
 * @param failures - Where failures and the answers after them go.
 * @param label - What to call the service, such as its name, or nothing to call it by the host
 *   that was asked, as for indexers, which share one way of asking.
 * @returns How to ask it, the same way.
 */
const createLoggedFetch =
  <Init extends { method?: string | undefined }>(
    reach: Reach<Init>,
    failures: FailureLog,
    label?: string,
  ): Reach<Init> =>
  async (url, init) => {
    const method = (init.method ?? 'GET').toUpperCase();
    const address = URL.parse(url);
    const asked = `${method} ${addressToLog(url)}`;
    const who = label ?? address?.host ?? url;
    const call = `${who} ${method} ${address?.pathname ?? url}`;

    try {
      const response = await reach(url, init);

      if (response.status >= 400 && response.status !== CONFLICT) {
        failures.failed(
          call,
          response.status.toString(),
          `${who}: ${asked} answered ${response.status.toString()}.`,
        );
      } else {
        failures.answered(call, `${who}: ${asked}`);
      }

      return response;
    } catch (error) {
      const why = error instanceof Error ? describeNetworkFailure(error) : String(error);

      failures.failed(call, why, `${who}: ${asked} failed: ${why}.`);

      throw error;
    }
  };

export { createLoggedFetch };
