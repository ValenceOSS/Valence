import { sayAgainIfAny } from '@ValenceI18n/sayAgainIfAny';
import { sayAgain } from '@ValenceI18n/sayAgain';
import { docsFor } from '@ValenceCore/functions/docsFor';
import { saidWhen } from '@ValenceClient/format/saidWhen';
import type { RequestsOverview } from '@ValenceContracts/schemas/Requests';
import type { RequestsHealth } from './RequestsHealth.types';
import { say } from '@ValenceI18n/say';

const LATELY_MS = 60 * 60 * 1000;

/**
 * Says how the browser that gets past Cloudflare's check is, as a badge in the same words and
 * colours as the requests service's own row, and what went wrong where something did. The
 * browser opens only when a site asks for it and closes once none has for a while, so a browser that
 * is not running is working rather than broken; one that will not start is the fault, and says why.
 *
 * A site that fails while others get through is that site's trouble, so the solver stays online and
 * names it. Only when nothing got through in the hour before the last failure is it a warning.
 *
 * @param overview - What the server last heard from the requests service.
 * @returns The badge's words and tone, and the line to show with it.
 */
const describeRequestsSolver = (overview: RequestsOverview): RequestsHealth => {
  const solver = overview.status?.solver ?? null;

  if (solver === null) {
    return {
      label: say('common.notChecked'),
      tone: 'quiet',
      detail: '',
    };
  }

  if (solver.startProblem !== null) {
    return {
      label: say('screens.requestsPanel.describeRequestsSolver.cantStart'),
      tone: 'danger',
      detail: say('screens.requestsPanel.describeRequestsSolver.itWouldNotStartStartProblem', {
        startProblem: sayAgain(solver.startProblem),
      }),
      help: docsFor('CloudflareCheckFailed'),
    };
  }

  if (solver.lastFailedAt !== null) {
    const isAnyThrough =
      solver.lastPassedAt !== null &&
      Date.parse(solver.lastFailedAt) - Date.parse(solver.lastPassedAt) <= LATELY_MS;
    const failedWhen = saidWhen(solver.lastFailedAt);
    const problem = sayAgainIfAny(solver.problem) ?? say('common.noReasonGiven');
    const site = solver.lastFailedSite ?? null;

    return {
      ...(isAnyThrough
        ? { label: say('common.online'), tone: 'success' }
        : {
            label: say('screens.requestsPanel.describeRequestsSolver.noSitesGettingThrough'),
            tone: 'warning',
          }),
      detail:
        failedWhen === null
          ? say('screens.requestsPanel.describeRequestsSolver.failedProblem', { problem })
          : site === null
            ? say('screens.requestsPanel.describeRequestsSolver.lastFailedWhenProblem', {
                when: failedWhen,
                problem,
              })
            : say('screens.requestsPanel.describeRequestsSolver.siteLastFailedWhenProblem', {
                site,
                when: failedWhen,
                problem,
              }),
      help: docsFor('CloudflareCheckFailed'),
    };
  }

  return {
    label: say('common.online'),
    tone: 'success',
    detail: '',
  };
};

export { describeRequestsSolver };
