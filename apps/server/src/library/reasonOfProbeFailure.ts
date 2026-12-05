import { saying } from '@ValenceI18n/saying';
import type { Said } from '@ValenceI18n/SaidSchema';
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
const reasonOfProbeFailure = (error: Error): Said =>
  !(error instanceof TranscoderError) || error.status !== COULD_NOT_PROBE
    ? reasonOfMediaServiceFailure(error)
    : error.answer === null
      ? saying('server.library.reasonOfProbeFailure.thisFileCouldNotBeRead')
      : saying('server.library.reasonOfProbeFailure.thisFileCouldNotBeReadBecause', {
          detail: error.answer,
        });

export { reasonOfProbeFailure };
