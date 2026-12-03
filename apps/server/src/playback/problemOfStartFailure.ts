import type { PlaybackProblem } from '@ValenceContracts/schemas/PlaybackProblem';
import { TranscoderError } from '@ValenceServer/transcoder/TranscoderClient';
import { StreamRefusal } from '@ValenceServer/streamSources/StreamRefusal';
import { codeOf } from '@ValenceServer/logging/codeOf';
import { failuresWithin } from '@ValenceServer/logging/failuresWithin';
import { UNREACHABLE_CODES } from '@ValenceServer/transcoder/UNREACHABLE_CODES';

const NOT_FOUND = 404;

const FORBIDDEN = 403;

/**
 * Which playback problem a session that would not start was, read from what failed: the media
 * service refusing the file as one it cannot find or may not read, the media service not answering
 * at all, a source refusing a streamed film, or anything else. A player says each differently, and the admin fixes each differently.
 *
 * @param error - What failed.
 * @returns The problem.
 */
const problemOfStartFailure = (error: Error): PlaybackProblem => {
  for (const held of failuresWithin(error)) {
    if (held instanceof StreamRefusal) {
      return held.problem;
    }

    if (held instanceof TranscoderError) {
      return held.status === NOT_FOUND
        ? 'missing'
        : held.status === FORBIDDEN
          ? 'unreadable'
          : 'unknown';
    }

    const code = codeOf(held);

    if (code !== null && UNREACHABLE_CODES.includes(code)) {
      return 'converterDown';
    }
  }

  return 'unknown';
};

export { problemOfStartFailure };
