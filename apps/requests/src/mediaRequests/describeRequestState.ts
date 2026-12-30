import { isGoneFromTheLibrary } from '@ValenceContracts/functions/isGoneFromTheLibrary';
import type { Message } from '@ValenceI18n/MessageSchema';
import type { MediaRequestState } from '@ValenceContracts/schemas/MediaRequest';
import type { ProblemCode } from '@ValenceContracts/schemas/ProblemCode';
import type { MediaRequestRecord } from '@ValenceRequests/mediaRequests/MediaRequestRecord';
import type { RequestItemRecord } from '@ValenceRequests/mediaRequests/RequestItemRecord';

const UNDER_WAY = ['downloading', 'filing', 'filed', 'chosen', 'searching'] as const;

/**
 * Where a request has got to as a whole, from where each of its films or episodes has: waiting on
 * approval or refused before anything else; then whatever is under way, the furthest along first;
 * then anything that failed, anything still wanted, and available once all that could be is.
 * Episodes that have not aired yet do not hold back a series that is otherwise all there, and a
 * film's further versions do not hold back a film whose first version is here. What went wrong
 * fetching something is said before what has only left the library.
 *
 * @param request - The request.
 * @param items - Its films or episodes.
 * @returns Its state, and what went wrong where something did, with the kind of problem it is.
 */
const describeRequestState = (
  request: Pick<MediaRequestRecord, 'approval' | 'problem' | 'problemCode'>,
  items: readonly Pick<
    RequestItemRecord,
    'state' | 'problem' | 'problemCode' | 'versionProfileId'
  >[],
): { state: MediaRequestState; problem: Message | null; problemCode: ProblemCode | null } => {
  if (request.approval !== 'approved') {
    return {
      state: request.approval === 'awaiting' ? 'awaitingApproval' : 'refused',
      problem: null,
      problemCode: null,
    };
  }

  const main = items.filter(
    (item) => item.versionProfileId === null || item.versionProfileId === undefined,
  );

  if (
    main.length > 0 &&
    main.length < items.length &&
    main.every((item) => item.state === 'available')
  ) {
    return { state: 'available', problem: null, problemCode: null };
  }

  const underWay = UNDER_WAY.find((state) => items.some((item) => item.state === state));
  const failed = items.find((item) => item.state === 'failed');
  const state: MediaRequestState =
    underWay ??
    (failed === undefined
      ? items.some((item) => item.state === 'wanted')
        ? 'wanted'
        : items.some((item) => item.state === 'available')
          ? 'available'
          : 'waiting'
      : 'failed');

  if (request.problem !== null) {
    return { state, problem: request.problem, problemCode: request.problemCode };
  }

  const standing = items.filter((item) => item.state === state);
  const wrong = standing.filter((item) => !isGoneFromTheLibrary(item));
  const telling = (wrong.length === 0 ? standing : wrong).find((item) => item.problem !== null);

  return { state, problem: telling?.problem ?? null, problemCode: telling?.problemCode ?? null };
};

export { describeRequestState };
