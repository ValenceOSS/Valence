import { sayVerbatim } from '@ValenceI18n/sayVerbatim';
import { saying } from '@ValenceI18n/saying';
import type { Said } from '@ValenceI18n/SaidSchema';
import { TranscoderError } from '@ValenceServer/transcoder/TranscoderClient';
import { describeFailure } from '@ValenceServer/logging/describeFailure';

const COULD_NOT_PROBE = 400;

/**
 * Says why a file could not be read during a scan: in plain words where the media service read it
 * and found nothing it understood, and as the failure itself where something else went wrong.
 *
 * @param error - What reading the file threw.
 * @returns The reason to keep against the file.
 */
const reasonOfProbeFailure = (error: Error): Said =>
  error instanceof TranscoderError && error.status === COULD_NOT_PROBE
    ? saying('server.library.reasonOfProbeFailure.thisFileCouldNotBeRead')
    : sayVerbatim(describeFailure(error));

export { reasonOfProbeFailure };
