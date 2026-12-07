import { useQuery } from '@tanstack/react-query';
import { InfoHeading } from '@ValenceUI/InfoHeading';
import { InfoRow } from '@ValenceUI/InfoRow';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import { describeAudioCodec } from '@ValenceClient/library/describeAudioCodec';
import { formatDuration } from '@ValenceCore/functions/formatDuration';
import { bitrateOf } from '@ValenceScreens/components/AdminArea/components/MediaPanel/components/FolderView/components/FileDetails/bitrateOf';
import type { TrackFactsProps } from './TrackFacts.types';
import { say } from '@ValenceI18n/say';

/**
 * What a music library knows of one of its tracks: who it is by, the album it is on and where on
 * it, how long it runs, and how it sounds — its format, whether it is lossless, its depth, rate and
 * bitrate. Says nothing until the track has arrived.
 *
 * @param mediaId - The track.
 */
const TrackFacts = ({ mediaId }: TrackFactsProps) => {
  const read = useQuery(musicQueries.tracks([mediaId]));
  const track = read.data?.[0];

  if (track === undefined) {
    return null;
  }

  return (
    <>
      <section className="flex flex-col">
        <InfoHeading>{say('screens.adminArea.titlePage.trackTable.track')}</InfoHeading>
        <InfoRow label={track.artists.length > 1 ? say('common.artists') : say('common.artist')}>
          {track.artists.map((artist) => artist.name).join(', ')}
        </InfoRow>
        <InfoRow label={say('common.album')}>{track.album.title}</InfoRow>
        {track.trackNumber === null ? null : (
          <InfoRow label={say('screens.adminArea.titlePage.trackTable.track')}>
            {track.discNumber === null || track.discNumber <= 1
              ? track.trackNumber.toString()
              : say('screens.adminArea.fileStreams.discAndTrack', {
                  disc: track.discNumber.toString(),
                  track: track.trackNumber.toString(),
                })}
          </InfoRow>
        )}
        <InfoRow label={say('screens.adminArea.titlePage.trackTable.length')}>
          {formatDuration(track.durationSeconds)}
        </InfoRow>
      </section>

      <section className="flex flex-col">
        <InfoHeading>{say('common.audio')}</InfoHeading>
        <InfoRow label={say('screens.reencodeDialog.codec')}>
          {[
            describeAudioCodec(track.codec.toLowerCase()),
            track.isLossless ? say('common.lossless') : null,
          ]
            .filter((part) => part !== null)
            .join(' · ')}
        </InfoRow>
        {track.bitDepth === null ? null : (
          <InfoRow label={say('screens.adminArea.fileStreams.bitDepth')}>
            {say('screens.adminArea.fileStreams.bits', { bits: track.bitDepth.toString() })}
          </InfoRow>
        )}
        {track.sampleRate === null ? null : (
          <InfoRow label={say('screens.adminArea.fileStreams.sampleRate')}>
            {say('screens.adminArea.fileStreams.kilohertz', {
              rate: Number((track.sampleRate / 1000).toFixed(1)).toString(),
            })}
          </InfoRow>
        )}
        {track.bitrateKbps === null ? null : (
          <InfoRow label={say('common.bitrate')}>{bitrateOf(track.bitrateKbps)}</InfoRow>
        )}
      </section>
    </>
  );
};

TrackFacts.displayName = 'TrackFacts';

export { TrackFacts };
