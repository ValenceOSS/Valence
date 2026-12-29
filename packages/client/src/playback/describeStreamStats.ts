import { translateMessage } from '@ValenceI18n/translateMessage';
import { t } from '@ValenceI18n/t';
import {
  describeAudioAxis,
  describeAxis,
  describeVideoAxis,
} from '@ValenceCore/functions/describePlaybackAxis';
import { describeTranscodeReuse } from '@ValenceCore/functions/describeTranscodeReuse';
import { formatDuration } from '@ValenceCore/functions/formatDuration';
import type { StartedSession } from '@ValenceClient/playback/startPlaybackSession';
import type { MediaDetail } from '@ValenceContracts/schemas/Library';

type StreamReading = {
  positionSeconds: number;
  bufferedSeconds: number;
  width: number | null;
  height: number | null;
  mimeType: string | null;
  bitrate: number | null;
  frameRate: number | null;
  range: string | null;
};

type StreamStatsGroup = {
  name: string;
  rows: [string, string][];
};

type StreamStatsInput = {
  title: string;
  mediaId: string;
  detail: MediaDetail | null;
  session: StartedSession | null;
  sessionStartSeconds: number;
  quality: string;
  reading: StreamReading;
};

/**
 * Describes a picture's size, or says nothing is known yet.
 *
 * @param width - How wide.
 * @param height - How tall.
 * @returns The size, or a note that there is none to report.
 */
const sizeOf = (width: number | null, height: number | null): string =>
  width === null || height === null || width === 0
    ? t('tv.player.streamStats.notReported')
    : `${width.toString()}x${height.toString()}`;

/**
 * Everything Valence knows about what is on screen and how it got there, in the groups the web's
 * stats for nerds uses: what the session is, what the file holds, what this device is being sent,
 * what the server decided to do with each part of the file, and how playing is faring. Shared by
 * the television and the phone, which each draw the groups in their own way.
 *
 * @param input - What is playing, the session serving it, and what the player says right now.
 * @returns The groups, in the order they are read.
 */
const describeStreamStats = ({
  title,
  mediaId,
  detail,
  session,
  sessionStartSeconds,
  quality,
  reading,
}: StreamStatsInput): StreamStatsGroup[] => {
  const audio = detail?.audioStreams[0] ?? null;
  const plan = session?.plan ?? null;

  return [
    {
      name: t('common.session'),
      rows: [
        [t('common.title'), title],
        [t('tv.player.streamStats.mediaId'), mediaId],
        [t('common.session'), session?.sessionId ?? t('tv.player.streamStats.notStarted')],
        [t('common.mode'), session?.mode ?? t('common.deciding')],
        [
          t('tv.player.streamStats.reused'),
          session === null ? t('common.deciding') : describeTranscodeReuse(session.reuse),
        ],
        [t('tv.player.streamStats.startsAt'), formatDuration(sessionStartSeconds)],
        [t('tv.player.streamStats.qualityAsked'), quality],
        [
          t('tv.player.streamStats.delivery'),
          session === null ? 'none' : session.delivery.kind === 'hls' ? 'HLS' : t('common.direct'),
        ],
      ],
    },
    {
      name: t('common.source'),
      rows: [
        [
          t('common.video'),
          detail === null
            ? 'unknown'
            : `${detail.videoCodec} ${sizeOf(detail.width, detail.height)} ${detail.videoRange}`,
        ],
        [
          t('common.audio'),
          audio === null
            ? 'none'
            : `${audio.codec} ${audio.channels.toString()}ch ${audio.language ?? ''}`.trim(),
        ],
        [
          t('common.subtitles'),
          detail === null || detail.subtitleStreams.length === 0
            ? 'none'
            : t('common.count.tracks', { count: detail.subtitleStreams.length }),
        ],
      ],
    },
    {
      name: t('tv.player.streamStats.output'),
      rows: [
        [t('common.size'), sizeOf(reading.width, reading.height)],
        [t('tv.player.streamStats.range'), reading.range ?? t('tv.player.streamStats.notReported')],
        [
          t('tv.player.streamStats.container'),
          reading.mimeType ?? t('tv.player.streamStats.notReported'),
        ],
        [
          t('common.bitrate'),
          reading.bitrate === null
            ? t('tv.player.streamStats.notReported')
            : `${Math.round(reading.bitrate / 1000).toString()}kbps`,
        ],
        [
          t('tv.player.streamStats.frameRate'),
          reading.frameRate === null
            ? t('tv.player.streamStats.notReported')
            : `${reading.frameRate.toFixed(3)}fps`,
        ],
      ],
    },
    {
      name: t('tv.player.streamStats.plan'),
      rows: [
        [
          t('tv.player.streamStats.container'),
          plan === null
            ? t('common.deciding')
            : describeAxis(plan.container.kind, translateMessage(plan.container.reason.detail)),
        ],
        [t('common.video'), plan === null ? t('common.deciding') : describeVideoAxis(plan.video)],
        [t('common.audio'), plan === null ? t('common.deciding') : describeAudioAxis(plan.audio)],
        [
          t('common.subtitles'),
          plan === null
            ? t('common.deciding')
            : describeAxis(plan.subtitles.kind, translateMessage(plan.subtitles.reason.detail)),
        ],
      ],
    },
    {
      name: t('common.playback'),
      rows: [
        [t('common.position'), formatDuration(reading.positionSeconds)],
        [
          t('tv.player.streamStats.bufferedAhead'),
          `${Math.max(0, reading.bufferedSeconds - reading.positionSeconds).toFixed(1)}s`,
        ],
      ],
    },
    ...(session === null || session.warnings.length === 0
      ? []
      : [
          {
            name: t('common.warnings'),
            rows: [
              [
                t('tv.player.streamStats.fromTheServer'),
                session.warnings.map(translateMessage).join(' · '),
              ],
            ] satisfies [string, string][],
          },
        ]),
  ];
};

export type { StreamReading, StreamStatsGroup, StreamStatsInput };

export { describeStreamStats };
