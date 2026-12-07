import { sayVerbatim } from '@ValenceI18n/sayVerbatim';
import { saying } from '@ValenceI18n/saying';
import type { Said } from '@ValenceI18n/SaidSchema';
import { codeOf } from '@ValenceServer/logging/codeOf';
import { describeFailure } from '@ValenceServer/logging/describeFailure';
import { failuresWithin } from '@ValenceServer/logging/failuresWithin';
import { TranscoderError } from '@ValenceServer/transcoder/TranscoderClient';
import { UNREACHABLE_CODES } from '@ValenceServer/transcoder/UNREACHABLE_CODES';

const OUTSIDE_THE_ROOTS = 403;

const TOO_SLOW_CODES: readonly string[] = [
  'UND_ERR_HEADERS_TIMEOUT',
  'UND_ERR_BODY_TIMEOUT',
  'ETIMEDOUT',
];

/**
 * Says why the media service could not do something with a file, for the job's issues and the
 * log: refused because the file is outside the folders it may read, not reached at all, too slow to
 * answer, or failed in its own words, rather than which call it was that failed.
 *
 * @param error - What the call to the media service threw.
 * @returns The reason, in plain words with the service's own where it gave any.
 */
const reasonOfMediaServiceFailure = (error: Error): Said => {
  for (const held of failuresWithin(error)) {
    if (held instanceof TranscoderError) {
      return held.status === OUTSIDE_THE_ROOTS
        ? saying('server.transcoder.reasonOfMediaServiceFailure.outsideTheMediaRoots')
        : saying('server.transcoder.reasonOfMediaServiceFailure.failed', {
            detail: held.answer ?? held.message,
          });
    }

    const code = codeOf(held);

    if (held.name === 'TimeoutError' || (code !== null && TOO_SLOW_CODES.includes(code))) {
      return saying('server.transcoder.reasonOfMediaServiceFailure.tookTooLong');
    }

    if (code !== null && UNREACHABLE_CODES.includes(code)) {
      return saying('server.transcoder.reasonOfMediaServiceFailure.unreachable');
    }
  }

  return sayVerbatim(describeFailure(error));
};

export { reasonOfMediaServiceFailure };
