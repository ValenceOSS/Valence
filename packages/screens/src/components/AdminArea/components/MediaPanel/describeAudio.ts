import { describeAudioCodec } from '@ValenceClient/library/describeAudioCodec';
import { describeChannels } from '@ValenceCore/functions/describeTrack';
import { t } from '@ValenceI18n/t';
import type { MediaSummary } from '@ValenceContracts/schemas/Library';

/**
 * Says a file's main sound track the way it is sold: its format, its channels, and Atmos where it
 * carries it.
 *
 * @param file - The file.
 * @returns Such as "Dolby Digital+ 5.1 · Atmos", or a dash where the file has no sound.
 */
const describeAudio = (file: MediaSummary): string =>
  file.audio === null || file.audio === undefined
    ? '—'
    : [
        `${describeAudioCodec(file.audio.codec.toLowerCase())} ${describeChannels(file.audio.channels)}`,
        ...(file.audio.isAtmos ? [t('phone.theBadges.shortenedForAPhone.atmos')] : []),
      ].join(' · ');

export { describeAudio };
