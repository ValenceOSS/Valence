import { toMessage } from '@ValenceI18n/toMessage';
import type { Message } from '@ValenceI18n/MessageSchema';
import { TranscoderError } from '@ValenceServer/transcoder/TranscoderClient';
import { reasonOfMediaServiceFailure } from '@ValenceServer/transcoder/reasonOfMediaServiceFailure';

const COULD_NOT_PROBE = 400;

/**
 * Says why a file could not be read during a scan: in plain words where the media service read it
 * and found nothing it understood, with what FFmpeg said where it said anything, and as any other
 * failure of the media service is said otherwise.
 *
 * @param error - What reading the file threw.
 * @returns The reason to keep against the file.
 */
const reasonOfProbeFailure = (error: Error): Message =>
  !(error instanceof TranscoderError) || error.status !== COULD_NOT_PROBE
    ? reasonOfMediaServiceFailure(error)
    : error.answer === null
      ? toMessage('server.library.reasonOfProbeFailure.thisFileCouldNotBeRead')
      : toMessage('server.library.reasonOfProbeFailure.thisFileCouldNotBeReadBecause', {
          detail: error.answer,
        });

export { reasonOfProbeFailure };
