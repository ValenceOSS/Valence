import { describe, expect, it, vi } from 'vitest';
import { createPlaybackService } from './createPlaybackService';
import { previewRequestFor } from '@ValenceServer/library/previewRequestFor';
import type { MediaItem } from '@ValenceContracts/schemas/MediaItem';
import type { DeviceProfile } from '@ValenceContracts/schemas/DeviceProfile';
import type {
  Placement,
  SessionSpec,
  Transcoder,
} from '@ValenceServer/transcoder/TranscoderClient';
import type { CreatePlaybackServiceOptions, MediaLookup } from './createPlaybackService';
import type { TranscodeReuse } from '@ValenceContracts/schemas/TranscodeReuse';
import type { PreviewQuality } from '@ValenceContracts/schemas/PreviewQuality';
import type { QualityStepId } from '@ValenceContracts/schemas/QualityStep';
import { fallbackEncodeKbpsFor } from '@ValenceCore/functions/fallbackEncodeKbpsFor';

const MEDIA_ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';

const bilingual: MediaItem = {
  id: MEDIA_ID,
  title: 'Arrival',
  year: 2016,
  container: 'mkv',
  durationSeconds: 7200,
  videoCodec: 'hevc',
  videoRange: 'HDR10',
  videoBitDepth: 8,
  canCopySegments: true,
  videoIsInterlaced: false,
  width: 3840,
  height: 2160,
  bitrateKbps: 24000,
  audioStreams: [
    { index: 1, codec: 'truehd', channels: 8, language: 'deu', isDefault: true, isAtmos: true },
    { index: 2, codec: 'aac', channels: 2, language: 'eng', isDefault: false, isAtmos: false },
  ],
  subtitleStreams: [],
};

const capableProfile: DeviceProfile = {
  schemaVersion: 1,
  name: 'Living room TV',
  maxWidth: 3840,
  maxHeight: 2160,
  maxBitrateKbps: 40000,
  maxAudioChannels: 8,
  supportedVideoRanges: ['SDR', 'HDR10'],
  tenBitVideoCodecs: [],
  maxVideoLevels: {},
  canPlayInterlaced: true,
  canPlayAnamorphic: true,
  canRotate: true,
  needsIdrKeyframes: false,
  unsupportedAudioProfiles: [],
  supportedSubtitleFormats: ['webvtt'],
  directPlayProfiles: [
    { container: 'mkv', videoCodecs: ['hevc', 'h264'], audioCodecs: ['truehd', 'aac'] },
  ],
  transcodingProfiles: [
    { container: 'ts', videoCodec: 'h264', audioCodec: 'aac', protocol: 'hls' },
  ],
};

/**
 * A media service that refuses everything it is not asked about.
 */
const anything = (): Transcoder => ({
  isReachable: () => Promise.resolve(true),
  measureCache: () => Promise.resolve(null),
  sweepPreviews: () => Promise.reject(new Error('not used')),
  forgetPreview: () => Promise.reject(new Error('not used')),
  requestDownload: () => Promise.reject(new Error('not used')),
  requestRendition: () => Promise.reject(new Error('not used')),
  stopRendition: () => Promise.resolve(false),
  forgetRendition: () => Promise.resolve(false),
  readDownloadFile: () => Promise.reject(new Error('not used')),
  stopDownload: () => Promise.reject(new Error('not used')),
  forgetDownload: () => Promise.reject(new Error('not used')),
  forgetTrickplay: () => Promise.reject(new Error('not used')),
  sweepTrickplay: () => Promise.reject(new Error('not used')),
  probe: () => Promise.reject(new Error('not used')),
  startSession: () =>
    Promise.resolve({
      id: 'session-1',
      manifest: '/session-1',
      encodesVideo: false,
      encodedForKeyframes: false,
      reuse: 'none' as const,
    }),
  readSessionFile: () => Promise.resolve(null),
  readFile: () => Promise.resolve(null),
  readAudioRendition: () => Promise.resolve(null),
  fingerprint: () => Promise.reject(new Error('not used')),
  requestTrickplay: () => Promise.reject(new Error('not used')),
  readTrickplayFile: () => Promise.resolve(null),
  stopSession: () => Promise.resolve(true),
  heartbeatSession: () => Promise.resolve(true),
  listFonts: () => Promise.resolve([]),
  readFont: () => Promise.resolve(new ArrayBuffer(0)),
  readSubtitle: () => Promise.reject(new Error('not used')),
  readFrame: () => Promise.reject(new Error('not used')),
  requestPreview: () => Promise.reject(new Error('not used')),
  readPreviewFile: () => Promise.resolve(null),
  readMonitor: () => Promise.resolve({}),
  openMonitorSocket: () => Promise.resolve(null),
  capabilities: () => Promise.resolve(CAPABILITIES),
});

/**
 * Every argument a start takes, in order, so a test can name only the ones it is about.
 *
 * @param asked - The track asked for, whether the client picks its own sound, and the language to
 *   hear.
 * @returns The arguments.
 */
const withEveryArgument = ({
  audioStreamIndex,
  picksItsOwnSound,
  audioLanguage,
}: {
  audioStreamIndex: number | undefined;
  picksItsOwnSound: boolean;
  audioLanguage?: string;
}) => ({
  all: [
    MEDIA_ID,
    capableProfile,
    0,
    audioStreamIndex,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    picksItsOwnSound,
    undefined,
    audioLanguage,
  ] as const,
});

const harness = (
  defaultAudioLanguage: string | null,
  encodesVideo = false,
  played: MediaItem = bilingual,
  reuse: TranscodeReuse = 'none',
  subtitles?: CreatePlaybackServiceOptions['subtitles'],
  isSplit = false,
  encodedForKeyframes = false,
  toneMaps = false,
) => {
  const media: MediaLookup = {
    findForPlayback: (mediaId) =>
      Promise.resolve(
        mediaId === MEDIA_ID
          ? {
              item: played,
              path: '/media/arrival.mkv',
              isSplit,
              defaultAudioLanguage,
              generation: 0,
            }
          : null,
      ),
  };

  const startedSpecs: SessionSpec[] = [];

  const transcoder: Transcoder = {
    isReachable: () => Promise.resolve(true),
    measureCache: () => Promise.resolve(null),
    sweepPreviews: () => Promise.reject(new Error('not used')),
    forgetPreview: () => Promise.reject(new Error('not used')),
    requestDownload: () => Promise.reject(new Error('not used')),
    requestRendition: () => Promise.reject(new Error('not used')),
    stopRendition: () => Promise.resolve(false),
    forgetRendition: () => Promise.resolve(false),
    readDownloadFile: () => Promise.reject(new Error('not used')),
    stopDownload: () => Promise.reject(new Error('not used')),
    forgetDownload: () => Promise.reject(new Error('not used')),
    forgetTrickplay: () => Promise.reject(new Error('not used')),
    sweepTrickplay: () => Promise.reject(new Error('not used')),
    probe: () => Promise.reject(new Error('not used')),
    startSession: (spec) => {
      startedSpecs.push(spec);

      return Promise.resolve({
        id: 'session-1',
        manifest: '/session-1',
        encodesVideo,
        encodedForKeyframes,
        toneMaps,
        reuse,
      });
    },
    readSessionFile: () => Promise.resolve(null),
    readFile: () => Promise.resolve(null),
    readAudioRendition: () => Promise.resolve(null),
    fingerprint: () => Promise.reject(new Error('not used')),
    requestTrickplay: () => Promise.reject(new Error('not used')),
    readTrickplayFile: () => Promise.resolve(null),
    stopSession: () => Promise.resolve(true),
    heartbeatSession: () => Promise.resolve(true),
    listFonts: () => Promise.resolve([]),
    readFont: () => Promise.resolve(new ArrayBuffer(0)),
    readSubtitle: () => Promise.reject(new Error('not used')),
    readFrame: () => Promise.reject(new Error('not used')),
    requestPreview: () => Promise.reject(new Error('not used')),
    readPreviewFile: () => Promise.resolve(null),
    readMonitor: () => Promise.resolve({}),
    openMonitorSocket: () => Promise.resolve(null),
    capabilities: () =>
      Promise.resolve({
        ffmpegVersion: 'test',
        probeVersion: 1,
        ffmpegSupported: true,
        encoders: [{ codec: 'h264', encoder: 'libx264', accel: 'none', verified: true }],
        hardwareAccels: [],
        hardwareScalers: [],
        hardwareOverlays: [],
        hardwareToneMaps: [],
        rejected: [],
        toneMapping: 'unavailable' as const,
        canBurnTextSubtitles: true,
        canBurnImageSubtitles: true,
        canWriteSubtitles: false,
        concurrentRenders: 0,
        chains: [],
      }),
  };

  const service = createPlaybackService({
    media,
    transcoder,
    sessionUrlPrefix: '/api/playback/session',
    directUrlPrefix: '/api/playback',
    trickplayUrlPrefix: '/api/playback/trickplay',
    ...(subtitles === undefined ? {} : { subtitles }),
  });

  return { service, startedSpecs };
};

const A_FILE_BESIDE_IT: NonNullable<CreatePlaybackServiceOptions['subtitles']> = {
  list: () =>
    Promise.resolve([
      {
        id: 'beside',
        language: 'en',
        label: 'English',
        format: 'srt',
        isForced: false,
        isHearingImpaired: false,
        delivery: 'text',
        streamIndex: null,
      },
    ]),
  fileOf: (mediaId, trackId) =>
    Promise.resolve(mediaId === MEDIA_ID && trackId === 'beside' ? '/media/arrival.en.srt' : null),
};

describe('createPlaybackService', () => {
  it('draws a subtitle file kept beside the film into the picture when asked to', async () => {
    const { service, startedSpecs } = harness('en', false, bilingual, 'none', A_FILE_BESIDE_IT);

    const outcome = await service.start(
      MEDIA_ID,
      capableProfile,
      0,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      'beside',
    );

    expect(outcome).toMatchObject({
      kind: 'started',
      session: { plan: { subtitles: { kind: 'burnIn', streamIndex: null } } },
    });
    expect(startedSpecs[0]).toMatchObject({
      subtitles: { kind: 'burnIn', subtitleFile: '/media/arrival.en.srt' },
    });
  });

  it('draws a split film’s own picture subtitles in, but never its own text ones', async () => {
    const withStreams: MediaItem = {
      ...bilingual,
      subtitleStreams: [
        { index: 3, format: 'srt', language: 'en', isForced: false },
        { index: 4, format: 'pgs', language: 'en', isForced: false },
      ],
    };
    const ownStreams: NonNullable<CreatePlaybackServiceOptions['subtitles']> = {
      list: () =>
        Promise.resolve(
          withStreams.subtitleStreams.map((stream) => ({
            id: `stream-${stream.index.toString()}`,
            language: 'en',
            label: 'English',
            format: stream.format,
            isForced: false,
            isHearingImpaired: false,
            delivery: 'text' as const,
            streamIndex: stream.index,
          })),
        ),
    };
    const burning = async (isSplit: boolean, trackId: string) => {
      const { service } = harness('en', false, withStreams, 'none', ownStreams, isSplit);

      return service.start(
        MEDIA_ID,
        capableProfile,
        0,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        trackId,
      );
    };

    await expect(burning(false, 'stream-3')).resolves.toMatchObject({
      session: { plan: { subtitles: { kind: 'burnIn', streamIndex: 3 } } },
    });
    await expect(burning(true, 'stream-3')).resolves.not.toMatchObject({
      session: { plan: { subtitles: { kind: 'burnIn' } } },
    });
    await expect(burning(true, 'stream-4')).resolves.toMatchObject({
      session: { plan: { subtitles: { kind: 'burnIn', streamIndex: 4 } } },
    });
  });

  it('ignores subtitles to burn in that the film does not have', async () => {
    const { service } = harness('en', false, bilingual, 'none', A_FILE_BESIDE_IT);

    const outcome = await service.start(
      MEDIA_ID,
      capableProfile,
      0,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      'nowhere',
    );

    expect(outcome).toMatchObject({
      kind: 'started',
      session: { plan: { subtitles: { kind: 'none' } } },
    });
  });

  it('reports an encode the media service substituted for a copy it refused', async () => {
    const { service } = harness('en', true);

    const outcome = await service.start(MEDIA_ID, capableProfile, 0);

    expect(outcome).toMatchObject({
      kind: 'started',
      session: {
        mode: 'Transcode',
        plan: {
          video: { kind: 'transcode', reason: { code: 'VideoNotSegmentable' } },
        },
      },
    });
  });

  it('gives the media service, and reports, an encode ceiling reckoned for H.264 rather than the source’s own', async () => {
    const { service, startedSpecs } = harness('en', true);
    const expected = fallbackEncodeKbpsFor(bilingual, capableProfile);

    const outcome = await service.start(MEDIA_ID, capableProfile, 0);

    expect(expected).toBeGreaterThan(bilingual.bitrateKbps);
    expect(startedSpecs[0]).toMatchObject({ fallbackBitrateKbps: expected });
    expect(outcome).toMatchObject({
      kind: 'started',
      session: { plan: { video: { kind: 'transcode', maxBitrateKbps: expected } } },
    });
  });

  it('says so when it is this browser’s keyframes the copy was refused for', async () => {
    const { service } = harness('en', true, bilingual, 'none', undefined, false, true);

    const outcome = await service.start(
      MEDIA_ID,
      { ...capableProfile, needsIdrKeyframes: true },
      0,
    );

    expect(outcome).toMatchObject({
      kind: 'started',
      session: {
        mode: 'Transcode',
        plan: {
          video: {
            kind: 'transcode',
            reason: {
              code: 'VideoNotSegmentable',
              detail: { code: 'server.playback.playbackService.thisBrowserStartsOnlyOnIdr' },
            },
          },
        },
      },
    });
  });

  it('says an HDR film the media service tone mapped arrives in SDR', async () => {
    const { service } = harness('en', true, bilingual, 'none', undefined, false, true, true);

    const outcome = await service.start(
      MEDIA_ID,
      { ...capableProfile, needsIdrKeyframes: true },
      0,
    );

    expect(outcome).toMatchObject({
      kind: 'started',
      session: { plan: { video: { kind: 'transcode', codec: 'h264', range: 'SDR' } } },
    });
  });

  it('keeps saying HDR where the media service could not tone map', async () => {
    const { service } = harness('en', true, bilingual, 'none', undefined, false, true, false);

    const outcome = await service.start(
      MEDIA_ID,
      { ...capableProfile, needsIdrKeyframes: true },
      0,
    );

    expect(outcome).toMatchObject({
      kind: 'started',
      session: { plan: { video: { kind: 'transcode', range: 'HDR10' } } },
    });
  });

  it('tells the media service a browser needs IDR keyframes', async () => {
    const { service, startedSpecs } = harness('en');

    await service.start(MEDIA_ID, { ...capableProfile, needsIdrKeyframes: true }, 0);

    expect(startedSpecs[0]).toMatchObject({ video: { kind: 'copy' }, needsIdrKeyframes: true });
  });

  it('asks nothing of the kind for a browser that takes any keyframe', async () => {
    const { service, startedSpecs } = harness('en');

    await service.start(MEDIA_ID, capableProfile, 0);

    expect(startedSpecs[0] !== undefined && 'needsIdrKeyframes' in startedSpecs[0]).toBe(false);
  });

  it('leaves the plan alone when the media service copied as it was asked to', async () => {
    const { service } = harness('en');

    const outcome = await service.start(MEDIA_ID, capableProfile, 0);

    expect(outcome).toMatchObject({
      kind: 'started',
      session: { plan: { video: { kind: 'passthrough' } } },
    });
  });

  it('passes on what the media service found already made', async () => {
    const { service } = harness('en', false, bilingual, 'whole');

    const outcome = await service.start(MEDIA_ID, capableProfile, 0);

    expect(outcome).toMatchObject({ kind: 'started', session: { reuse: 'whole' } });
  });

  it('says nothing was reused where the media service says nothing was', async () => {
    const { service } = harness('en');

    const outcome = await service.start(MEDIA_ID, capableProfile, 0);

    expect(outcome).toMatchObject({ kind: 'started', session: { reuse: 'none' } });
  });

  it('reports no reuse at all for direct play, which asks the media service nothing', async () => {
    const { service } = harness(null, false, { ...bilingual, videoCodec: 'h264' });

    const outcome = await service.start(MEDIA_ID, capableProfile, 0);

    expect(outcome).toMatchObject({
      kind: 'started',
      session: { delivery: { kind: 'direct' }, reuse: null },
    });
  });

  it('direct plays when no language is forced', async () => {
    const { service } = harness(null, false, { ...bilingual, videoCodec: 'h264' });

    const outcome = await service.start(MEDIA_ID, capableProfile, 0);

    expect(outcome).toMatchObject({ kind: 'started', session: { delivery: { kind: 'direct' } } });
  });

  it('streams a file it would hand over, where a device being cast to will play it', async () => {
    const { service } = harness(null, false, { ...bilingual, videoCodec: 'h264' });

    const outcome = await service.start(
      MEDIA_ID,
      capableProfile,
      0,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      true,
    );

    expect(outcome).toMatchObject({ kind: 'started', session: { delivery: { kind: 'hls' } } });
  });

  it('hands over an HEVC file whose container carries no tag to get wrong', async () => {
    const { service } = harness(null);

    const outcome = await service.start(MEDIA_ID, capableProfile, 0);

    expect(outcome).toMatchObject({ kind: 'started', session: { delivery: { kind: 'direct' } } });
  });

  it('sends an hev1 file through a session, since only a session can mark the tag it needs', async () => {
    const { service } = harness(null, false, {
      ...bilingual,
      container: 'mp4',
      videoCodecTag: 'hev1',
    });

    const takesMp4: DeviceProfile = {
      ...capableProfile,
      directPlayProfiles: [
        { container: 'mp4', videoCodecs: ['hevc', 'h264'], audioCodecs: ['truehd', 'aac'] },
      ],
    };

    const outcome = await service.start(MEDIA_ID, takesMp4, 0);

    expect(outcome).toMatchObject({ kind: 'started', session: { delivery: { kind: 'hls' } } });
  });

  it('hands over an hvc1 file, which is what the tag is there to say', async () => {
    const { service } = harness(null, false, {
      ...bilingual,
      container: 'mp4',
      videoCodecTag: 'hvc1',
    });

    const takesMp4: DeviceProfile = {
      ...capableProfile,
      directPlayProfiles: [
        { container: 'mp4', videoCodecs: ['hevc', 'h264'], audioCodecs: ['truehd', 'aac'] },
      ],
    };

    const outcome = await service.start(MEDIA_ID, takesMp4, 0);

    expect(outcome).toMatchObject({ kind: 'started', session: { delivery: { kind: 'direct' } } });
  });

  it('direct plays when the forced language matches the file default', async () => {
    const { service } = harness('de', false, { ...bilingual, videoCodec: 'h264' });

    const outcome = await service.start(MEDIA_ID, capableProfile, 0);

    expect(outcome).toMatchObject({ kind: 'started', session: { delivery: { kind: 'direct' } } });
  });

  it('falls back to a session, rather than a direct file serve, when the forced language differs from the file default', async () => {
    const { service, startedSpecs } = harness('en');

    const outcome = await service.start(MEDIA_ID, capableProfile, 0);

    expect(outcome).toMatchObject({ kind: 'started', session: { delivery: { kind: 'hls' } } });
    expect(startedSpecs).toMatchObject([{ audioStreamIndex: 2 }]);
  });

  it('says where a session may be placed, and which device it went to', async () => {
    const placement = {
      devices: [{ id: 'pci:0', maxStreams: null }],
      whenFull: 'software' as const,
    };
    const placed: (Placement | null | undefined)[] = [];
    const service = createPlaybackService({
      media: {
        findForPlayback: () =>
          Promise.resolve({
            item: bilingual,
            path: '/media/arrival.mkv',
            defaultAudioLanguage: 'en',
            generation: 0,
          }),
      },
      transcoder: {
        ...anything(),
        startSession: (_spec, _deviceId, _variants, asked) => {
          placed.push(asked);

          return Promise.resolve({
            id: 'session-1',
            manifest: '/session-1',
            encodesVideo: true,
            encodedForKeyframes: false,
            reuse: 'none' as const,
            hardware: { deviceId: 'pci:0', deviceName: 'RTX 5080', accel: 'nvenc' },
          });
        },
      },
      sessionUrlPrefix: '/api/playback/session',
      directUrlPrefix: '/api/playback',
      trickplayUrlPrefix: '/api/playback/trickplay',
      placement: () => Promise.resolve(placement),
    });

    const outcome = await service.start(MEDIA_ID, capableProfile, 0);

    expect(placed).toEqual([placement]);
    expect(outcome).toMatchObject({
      kind: 'started',
      session: { hardware: { deviceId: 'pci:0', deviceName: 'RTX 5080', accel: 'nvenc' } },
    });
  });

  it('streams a track the viewer chose that the file does not play by itself', async () => {
    const { service, startedSpecs } = harness('de');

    const outcome = await service.start(MEDIA_ID, capableProfile, 0, 2);

    expect(outcome).toMatchObject({ kind: 'started', session: { delivery: { kind: 'hls' } } });
    expect(startedSpecs).toMatchObject([{ audioStreamIndex: 2 }]);
  });

  it('plans for the track the viewer chose, not the one the file plays by itself', async () => {
    const { service, startedSpecs } = harness(null, false, {
      ...bilingual,
      videoCodec: 'h264',
      audioStreams: [
        { index: 1, codec: 'dts', channels: 8, language: 'eng', isDefault: true, isAtmos: false },
        { index: 2, codec: 'aac', channels: 6, language: 'eng', isDefault: false, isAtmos: false },
      ],
    });

    await service.start(MEDIA_ID, capableProfile, 0, 2);
    await service.start(MEDIA_ID, capableProfile, 0, 1);

    expect(startedSpecs).toMatchObject([
      { audioStreamIndex: 2, audio: { kind: 'copy' } },
      { audioStreamIndex: 1, audio: { kind: 'encode', encoder: 'aac' } },
    ]);
  });

  it('hands the file over as it is where the viewer chose the track it plays by itself, over the forced language', async () => {
    const { service, startedSpecs } = harness('en');

    const outcome = await service.start(MEDIA_ID, capableProfile, 0, 1);

    expect(outcome).toMatchObject({
      kind: 'started',
      session: { delivery: { kind: 'direct' }, plan: { audio: { streamIndex: 1 } } },
    });
    expect(startedSpecs).toEqual([]);
  });

  it('hands the whole file to a client that picks its own sound, though it named a track', async () => {
    const { service, startedSpecs } = harness('de', false, { ...bilingual, videoCodec: 'h264' });
    const { all } = withEveryArgument({ audioStreamIndex: 1, picksItsOwnSound: true });

    const outcome = await service.start(...all);

    expect(outcome).toMatchObject({ kind: 'started', session: { delivery: { kind: 'direct' } } });
    expect(startedSpecs).toEqual([]);
  });

  it('hands the whole file to a client that picks its own sound, though the language chosen is not the file’s first', async () => {
    const { service, startedSpecs } = harness('en', false, { ...bilingual, videoCodec: 'h264' });
    const { all } = withEveryArgument({ audioStreamIndex: undefined, picksItsOwnSound: true });

    const outcome = await service.start(...all);

    expect(outcome).toMatchObject({
      kind: 'started',
      session: { delivery: { kind: 'direct' }, plan: { audio: { streamIndex: 2 } } },
    });
    expect(startedSpecs).toEqual([]);
  });

  it('streams the language chosen when it is not the file’s first and the client cannot pick its own sound', async () => {
    const { service, startedSpecs } = harness('en', false, { ...bilingual, videoCodec: 'h264' });

    const outcome = await service.start(MEDIA_ID, capableProfile, 0);

    expect(outcome).toMatchObject({ kind: 'started', session: { delivery: { kind: 'hls' } } });
    expect(startedSpecs).toHaveLength(1);
  });

  it('delivers the named track where the file cannot go whole, though the client picks its own sound', async () => {
    const { service, startedSpecs } = harness('en', false, { ...bilingual, container: 'mp4' });
    const { all } = withEveryArgument({ audioStreamIndex: 1, picksItsOwnSound: true });

    const outcome = await service.start(...all);

    expect(outcome).toMatchObject({ kind: 'started', session: { delivery: { kind: 'hls' } } });
    expect(startedSpecs).toMatchObject([{ audioStreamIndex: 1 }]);
  });

  it('carries the forced language into the dry-run explanation', async () => {
    const { service } = harness('en');

    const explanation = await service.explain(MEDIA_ID, capableProfile);

    expect(explanation?.plan.audio).toMatchObject({ streamIndex: 2 });
  });

  describe('asked for a language to hear', () => {
    const episode: MediaItem = {
      ...bilingual,
      videoCodec: 'h264',
      audioStreams: [
        { index: 1, codec: 'aac', channels: 2, language: 'jpn', isDefault: true, isAtmos: false },
        { index: 2, codec: 'aac', channels: 2, language: 'eng', isDefault: false, isAtmos: false },
      ],
    };

    it('streams the library’s own language where nothing was asked, which is what forgot the choice', async () => {
      const { service, startedSpecs } = harness('en', false, episode);

      const outcome = await service.start(MEDIA_ID, capableProfile, 0);

      expect(outcome).toMatchObject({ session: { delivery: { kind: 'hls' } } });
      expect(startedSpecs).toMatchObject([{ audioStreamIndex: 2 }]);
    });

    it('hands the file over as it is where the language asked for is the track it plays by itself', async () => {
      const { service, startedSpecs } = harness('en', false, episode);
      const { all } = withEveryArgument({
        audioStreamIndex: undefined,
        picksItsOwnSound: false,
        audioLanguage: 'jpn',
      });

      const outcome = await service.start(...all);

      expect(outcome).toMatchObject({
        kind: 'started',
        session: { delivery: { kind: 'direct' }, plan: { audio: { streamIndex: 1 } } },
      });
      expect(startedSpecs).toEqual([]);
    });

    it('reads the language in any spelling', async () => {
      const { service } = harness('en', false, episode);
      const { all } = withEveryArgument({
        audioStreamIndex: undefined,
        picksItsOwnSound: false,
        audioLanguage: 'ja',
      });

      await expect(service.start(...all)).resolves.toMatchObject({
        session: { delivery: { kind: 'direct' }, plan: { audio: { streamIndex: 1 } } },
      });
    });

    it('streams the track in that language where it is not the one the file plays by itself', async () => {
      const { service, startedSpecs } = harness('de', false, { ...bilingual, videoCodec: 'h264' });
      const { all } = withEveryArgument({
        audioStreamIndex: undefined,
        picksItsOwnSound: false,
        audioLanguage: 'eng',
      });

      const outcome = await service.start(...all);

      expect(outcome).toMatchObject({
        session: { delivery: { kind: 'hls' }, plan: { audio: { streamIndex: 2 } } },
      });
      expect(startedSpecs).toMatchObject([{ audioStreamIndex: 2 }]);
    });

    it('has an encoding session carry the track in that language', async () => {
      const { service, startedSpecs } = harness('de', true, bilingual);
      const { all } = withEveryArgument({
        audioStreamIndex: undefined,
        picksItsOwnSound: false,
        audioLanguage: 'en',
      });

      await service.start(...all);

      expect(startedSpecs).toMatchObject([{ audioStreamIndex: 2 }]);
    });

    it('keeps a track a viewer chose over the language', async () => {
      const { service, startedSpecs } = harness('en', false, episode);
      const { all } = withEveryArgument({
        audioStreamIndex: 2,
        picksItsOwnSound: false,
        audioLanguage: 'jpn',
      });

      const outcome = await service.start(...all);

      expect(outcome).toMatchObject({ session: { delivery: { kind: 'hls' } } });
      expect(startedSpecs).toMatchObject([{ audioStreamIndex: 2 }]);
    });

    it('hands the file over as it is where the track chosen is the one it plays by itself', async () => {
      const { service, startedSpecs } = harness('en', false, episode);
      const { all } = withEveryArgument({
        audioStreamIndex: 1,
        picksItsOwnSound: false,
        audioLanguage: 'jpn',
      });

      const outcome = await service.start(...all);

      expect(outcome).toMatchObject({
        kind: 'started',
        session: { delivery: { kind: 'direct' }, plan: { audio: { streamIndex: 1 } } },
      });
      expect(startedSpecs).toEqual([]);
    });

    it('streams a second track chosen in the language the file plays by itself', async () => {
      const { service, startedSpecs } = harness('en', false, {
        ...episode,
        audioStreams: [
          ...episode.audioStreams,
          {
            index: 3,
            codec: 'aac',
            channels: 2,
            language: 'jpn',
            isDefault: false,
            isAtmos: false,
          },
        ],
      });
      const { all } = withEveryArgument({
        audioStreamIndex: 3,
        picksItsOwnSound: false,
      });

      const outcome = await service.start(...all);

      expect(outcome).toMatchObject({ session: { delivery: { kind: 'hls' } } });
      expect(startedSpecs).toMatchObject([{ audioStreamIndex: 3 }]);
    });

    it('keeps the library’s own language where the title has nothing in the one asked for', async () => {
      const { service, startedSpecs } = harness('en', false, episode);
      const { all } = withEveryArgument({
        audioStreamIndex: undefined,
        picksItsOwnSound: false,
        audioLanguage: 'fre',
      });

      await service.start(...all);

      expect(startedSpecs).toMatchObject([{ audioStreamIndex: 2 }]);
    });

    it('explains the plan in the language asked for', async () => {
      const { service } = harness('en', false, episode);

      const explanation = await service.explain(MEDIA_ID, capableProfile, undefined, 'jpn');

      expect(explanation).toMatchObject({
        mode: 'DirectPlay',
        plan: { audio: { streamIndex: 1 } },
      });
    });
  });

  it('delegates a heartbeat to the media service', async () => {
    const { service } = harness(null);

    await expect(service.heartbeat('session-1', false)).resolves.toBe(true);
  });
});

const item = (overrides: Partial<MediaItem> = {}): MediaItem => ({
  id: MEDIA_ID,
  title: 'Arrival',
  container: 'mp4',
  durationSeconds: 7200,
  videoCodec: 'h264',
  videoRange: 'SDR',
  videoBitDepth: 8,
  canCopySegments: true,
  videoIsInterlaced: false,
  width: 1920,
  height: 1080,
  bitrateKbps: 8000,
  audioStreams: [
    { index: 1, codec: 'aac', channels: 2, language: 'eng', isDefault: true, isAtmos: false },
  ],
  subtitleStreams: [],
  ...overrides,
});

/**
 * A client that plays anything, so a plan comes back as passthrough unless a test deliberately asks
 * for something it cannot manage.
 */
const profile = (overrides: Partial<DeviceProfile> = {}): DeviceProfile => ({
  schemaVersion: 1,
  name: 'Browser',
  maxWidth: 3840,
  maxHeight: 2160,
  maxBitrateKbps: 40000,
  maxAudioChannels: 8,
  supportedVideoRanges: ['SDR', 'HDR10'],
  tenBitVideoCodecs: [],
  maxVideoLevels: {},
  canPlayInterlaced: true,
  canPlayAnamorphic: true,
  canRotate: true,
  needsIdrKeyframes: false,
  unsupportedAudioProfiles: [],
  supportedSubtitleFormats: ['srt', 'webvtt'],
  directPlayProfiles: [{ container: 'mp4', videoCodecs: ['h264'], audioCodecs: ['aac'] }],
  transcodingProfiles: [
    { container: 'ts', videoCodec: 'h264', audioCodec: 'aac', protocol: 'hls' },
  ],
  ...overrides,
});

const CAPABILITIES = {
  ffmpegVersion: 'ffmpeg 9.0',
  probeVersion: 1,
  ffmpegSupported: true,
  encoders: [{ codec: 'h264', encoder: 'libx264', accel: 'none', verified: true }],
  hardwareAccels: [],
  toneMapping: 'zscale' as const,
  canBurnTextSubtitles: true,
  canBurnImageSubtitles: true,
  canWriteSubtitles: false,
  concurrentRenders: 0,
  chains: [],
  hardwareScalers: [],
  hardwareOverlays: [],
  hardwareToneMaps: [],
  rejected: [],
};

/**
 * The media service and the library, both as ports.
 */
const build = (
  transcoderOverrides: Partial<Transcoder> = {},
  found: Awaited<ReturnType<MediaLookup['findForPlayback']>> | undefined = undefined,
  previewQuality: PreviewQuality | undefined = undefined,
  options: Pick<
    CreatePlaybackServiceOptions,
    'readSessionFromDisk' | 'usesKeyframeThumbnails' | 'subtitles'
  > = {},
) => {
  const transcoder: Transcoder = {
    ...anything(),
    capabilities: () => Promise.resolve(CAPABILITIES),
    startSession: () =>
      Promise.resolve({
        id: 'session-1',
        manifest: 'index.m3u8',
        encodesVideo: false,
        encodedForKeyframes: false,
        reuse: 'none' as const,
      }),
    readFrame: () => Promise.resolve(new ArrayBuffer(4)),
    requestPreview: () => Promise.resolve({ id: 'clip-1', url: '/clip', isReady: true }),
    requestTrickplay: () =>
      Promise.resolve({
        id: 'sheet-1',
        intervalSeconds: 10,
        tileWidth: 160,
        tileHeight: 90,
        columns: 5,
        rows: 5,
        sheets: [],
        index: 'thumbnails.vtt',
        isReady: true,
      }),
    ...transcoderOverrides,
  };

  const media: MediaLookup = {
    findForPlayback: () =>
      Promise.resolve(
        found === undefined
          ? { item: item(), path: '/media/arrival.mp4', defaultAudioLanguage: null, generation: 0 }
          : found,
      ),
  };

  return {
    transcoder,
    service: createPlaybackService({
      media,
      transcoder,
      sessionUrlPrefix: '/api/playback/session',
      directUrlPrefix: '/api/media',
      trickplayUrlPrefix: '/api/trickplay',
      ...options,
      ...(previewQuality === undefined
        ? {}
        : { previewQuality: () => Promise.resolve(previewQuality) }),
    }),
  };
};

const nothingInTheLibrary = (transcoderOverrides: Partial<Transcoder> = {}) =>
  build(transcoderOverrides, null);

describe('explaining what would happen', () => {
  it('says the mode and the plan for something in the library', async () => {
    const { service } = build();

    await expect(service.explain(MEDIA_ID, profile())).resolves.toMatchObject({
      plan: { video: { kind: 'passthrough' } },
    });
  });

  it('has nothing to explain about something that is not there', async () => {
    const { service } = nothingInTheLibrary();

    await expect(service.explain(MEDIA_ID, profile())).resolves.toBeNull();
  });
});

describe('starting playback', () => {
  it('converts a file it would have handed over, once a copy of it failed to play', async () => {
    const { service } = build();

    const outcome = await service.start(
      MEDIA_ID,
      profile(),
      15,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      'picture',
    );

    expect(outcome).toMatchObject({
      kind: 'started',
      session: {
        delivery: { kind: 'hls' },
        plan: { video: { kind: 'transcode', reason: { code: 'ClientCouldNotPlayTheCopy' } } },
      },
    });
  });

  describe('beside an HDR copy', () => {
    const hdrCopy = item({
      container: 'mkv',
      videoCodec: 'hevc',
      videoRange: 'HDR10',
      videoBitDepth: 10,
      width: 3840,
      height: 2160,
      bitrateKbps: 30000,
    });
    const phone = profile({
      tenBitVideoCodecs: ['hevc'],
      directPlayProfiles: [{ container: 'mp4', videoCodecs: ['hevc'], audioCodecs: ['aac'] }],
      transcodingProfiles: [
        { container: 'mp4', videoCodec: 'h264', audioCodec: 'aac', protocol: 'hls' },
      ],
    });
    const found = {
      item: hdrCopy,
      path: '/media/a-film.mkv',
      defaultAudioLanguage: null,
      generation: 0,
    };

    const offeredFor = async (
      isAdaptive: boolean,
      toneMapping: 'zscale' | 'unavailable' = 'zscale',
    ) => {
      const offered: (readonly SessionSpec[] | undefined)[] = [];
      const { service } = build(
        {
          capabilities: () => Promise.resolve({ ...CAPABILITIES, toneMapping }),
          startSession: (_spec, _deviceId, _variants, _placement, deferredVariants) => {
            offered.push(deferredVariants);

            return Promise.resolve({
              id: 'session-1',
              manifest: 'index.m3u8',
              encodesVideo: false,
              encodedForKeyframes: false,
              reuse: 'none' as const,
            });
          },
        },
        found,
      );

      await service.start(
        MEDIA_ID,
        phone,
        0,
        undefined,
        undefined,
        undefined,
        undefined,
        isAdaptive,
      );

      return offered.flatMap((each) => each ?? []);
    };

    it('offers a tone mapped SDR picture for a player that cannot show HDR', async () => {
      const offered = await offeredFor(true);

      expect(offered).toHaveLength(1);
      expect(offered[0]?.video).toMatchObject({ kind: 'encode', toneMap: 'zscale' });
    });

    it('offers nothing to a player that was not asked to switch between pictures', async () => {
      await expect(offeredFor(false)).resolves.toStrictEqual([]);
    });

    it('offers nothing where this server cannot tone map', async () => {
      await expect(offeredFor(true, 'unavailable')).resolves.toStrictEqual([]);
    });
  });

  it('serves the file itself when nothing needs changing', async () => {
    const { service } = build();

    await expect(service.start(MEDIA_ID, profile(), 0)).resolves.toMatchObject({
      kind: 'started',
      session: { delivery: { kind: 'direct', url: `/api/media/${MEDIA_ID}/file` } },
    });
  });

  it('streams a film kept as several files rather than handing over its first part', async () => {
    const { service } = build(
      {},
      {
        item: item(),
        path: '/media/arrival - cd1.mp4',
        isSplit: true,
        defaultAudioLanguage: null,
        generation: 0,
      },
    );

    await expect(service.start(MEDIA_ID, profile(), 0)).resolves.toMatchObject({
      kind: 'started',
      session: { delivery: { kind: 'hls' } },
    });
    await expect(service.readDirectFile(MEDIA_ID, null)).resolves.toBeNull();
  });

  it('says where the DASH manifest is, for a session the media service wrote one for', async () => {
    const { service } = build({
      startSession: () =>
        Promise.resolve({
          id: 'session-1',
          manifest: 'index.m3u8',
          encodesVideo: false,
          encodedForKeyframes: false,
          reuse: 'none' as const,
          dashManifest: '/sessions/session-1/manifest.mpd',
        }),
    });

    const started = await service.start(
      MEDIA_ID,
      profile({
        directPlayProfiles: [{ container: 'mp4', videoCodecs: ['vp9'], audioCodecs: ['aac'] }],
      }),
      0,
    );

    expect(started).toMatchObject({
      session: {
        delivery: { kind: 'hls', dashUrl: '/api/playback/session/session-1/manifest.mpd' },
      },
    });
  });

  it('offers no DASH manifest where the media service wrote none', async () => {
    const { service } = build();

    const started = await service.start(
      MEDIA_ID,
      profile({
        directPlayProfiles: [{ container: 'mp4', videoCodecs: ['vp9'], audioCodecs: ['aac'] }],
      }),
      0,
    );

    expect(started).toMatchObject({ session: { delivery: { kind: 'hls', dashUrl: null } } });
  });

  it('converts when the client cannot play what is there', async () => {
    const { service } = build();

    const started = await service.start(
      MEDIA_ID,
      profile({
        directPlayProfiles: [{ container: 'mp4', videoCodecs: ['vp9'], audioCodecs: ['aac'] }],
      }),
      0,
    );

    expect(started).toMatchObject({
      kind: 'started',
      session: {
        delivery: { kind: 'hls', manifestUrl: '/api/playback/session/session-1/index.m3u8' },
      },
    });
  });

  it('converts rather than serving the file when a particular audio track was asked for', async () => {
    const { service } = build();

    const started = await service.start(MEDIA_ID, profile(), 0, 2);

    expect(started).toMatchObject({ kind: 'started', session: { delivery: { kind: 'hls' } } });
  });

  it('has nothing to start for something that is not there', async () => {
    const { service } = nothingInTheLibrary();

    await expect(service.start(MEDIA_ID, profile(), 0)).resolves.toEqual({ kind: 'notFound' });
  });

  it('passes on what the media service said when it could not start', async () => {
    const { service } = build({
      startSession: () => Promise.reject(new Error('ffmpeg would not start')),
    });

    await expect(
      service.start(
        MEDIA_ID,
        profile({
          directPlayProfiles: [{ container: 'mp4', videoCodecs: ['vp9'], audioCodecs: ['aac'] }],
        }),
        0,
      ),
    ).resolves.toEqual({ kind: 'failed', reason: 'ffmpeg would not start', problem: 'unknown' });
  });

  it('asks the media service what it can do once, rather than on every play', async () => {
    const capabilities = vi.fn(() => Promise.resolve(CAPABILITIES));
    const { service } = build({ capabilities });
    const converting = profile({
      directPlayProfiles: [{ container: 'mp4', videoCodecs: ['vp9'], audioCodecs: ['aac'] }],
    });

    await service.start(MEDIA_ID, converting, 0);
    await service.start(MEDIA_ID, converting, 0);

    expect(capabilities).toHaveBeenCalledTimes(1);
  });

  it('keeps an empty capability answer instead of probing again on every play', async () => {
    const capabilities = vi.fn(() => Promise.resolve({ ...CAPABILITIES, encoders: [] }));
    const { service } = build({ capabilities });
    const converting = profile({
      directPlayProfiles: [{ container: 'mp4', videoCodecs: ['vp9'], audioCodecs: ['aac'] }],
    });

    await service.start(MEDIA_ID, converting, 0);
    await service.start(MEDIA_ID, converting, 0);

    expect(capabilities).toHaveBeenCalledTimes(1);
  });
});

describe('the files a player asks for while it is watching', () => {
  it('asks the transcoder for nothing outside its thumbnails', async () => {
    const readTrickplayFile = vi.fn(() => Promise.resolve(null));
    const { service } = build({ readTrickplayFile });

    await expect(service.readTrickplayFile('../../../../proc/1', 'environ')).resolves.toBeNull();
    expect(readTrickplayFile).not.toHaveBeenCalled();
  });

  it('reads a file belonging to a session', async () => {
    const readSessionFile = vi.fn(() => Promise.resolve(null));
    const { service } = build({ readSessionFile });

    await service.readSessionFile('session-1', 'segment-0.ts');

    expect(readSessionFile).toHaveBeenCalledWith('session-1', 'segment-0.ts');
  });

  it('reads a segment off the disk where the media service says where it is', async () => {
    const onDisk = {
      body: new Blob(['segment']).stream(),
      contentType: 'video/mp4',
      status: 200,
      contentRange: null,
      contentLength: '7',
    };
    const readSessionFromDisk = vi.fn(() => Promise.resolve(onDisk));
    const readSessionFile = vi.fn(() => Promise.resolve(null));
    const { service } = build(
      {
        readSessionFile,
        locateSessionFile: () =>
          Promise.resolve({
            kind: 'located' as const,
            files: ['/transcodes/s/segment_1.m4s'],
            contentType: 'video/mp4',
          }),
      },
      undefined,
      undefined,
      { readSessionFromDisk },
    );

    expect(await service.readSessionFile('session-1', 'segment_1.m4s')).toBe(onDisk);
    expect(readSessionFromDisk).toHaveBeenCalledWith(['/transcodes/s/segment_1.m4s'], 'video/mp4');
    expect(readSessionFile).not.toHaveBeenCalled();
  });

  it('passes on the bytes a media service too old to say where a segment is sent instead', async () => {
    const sent = {
      body: new Blob(['segment']).stream(),
      contentType: 'video/mp4',
      status: 200,
      contentRange: null,
      contentLength: '7',
    };
    const { service } = build(
      { locateSessionFile: () => Promise.resolve({ kind: 'bytes' as const, file: sent }) },
      undefined,
      undefined,
      { readSessionFromDisk: () => Promise.reject(new Error('not used')) },
    );

    expect(await service.readSessionFile('session-1', 'segment_1.m4s')).toBe(sent);
  });

  it('asks the media service for the bytes where it cannot say where they are', async () => {
    const readSessionFile = vi.fn(() => Promise.resolve(null));
    const { service } = build(
      {
        readSessionFile,
        locateSessionFile: () => Promise.resolve({ kind: 'unlocatable' as const }),
      },
      undefined,
      undefined,
      { readSessionFromDisk: () => Promise.reject(new Error('not used')) },
    );

    await service.readSessionFile('session-1', 'index.m3u8');

    expect(readSessionFile).toHaveBeenCalledWith('session-1', 'index.m3u8');
  });

  it('asks the media service for the bytes where the files cannot be opened here', async () => {
    const readSessionFile = vi.fn(() => Promise.resolve(null));
    const { service } = build(
      {
        readSessionFile,
        locateSessionFile: () =>
          Promise.resolve({
            kind: 'located' as const,
            files: ['/elsewhere/segment_1.m4s'],
            contentType: 'video/mp4',
          }),
      },
      undefined,
      undefined,
      { readSessionFromDisk: () => Promise.resolve(null) },
    );

    await service.readSessionFile('session-1', 'segment_1.m4s');

    expect(readSessionFile).toHaveBeenCalledWith('session-1', 'segment_1.m4s');
  });

  it('reads the file itself, at the path the library holds', async () => {
    const readFile = vi.fn(() => Promise.resolve(null));
    const { service } = build({ readFile });

    await service.readDirectFile(MEDIA_ID, 'bytes=0-1');

    expect(readFile).toHaveBeenCalledWith('/media/arrival.mp4', 'bytes=0-1');
  });

  it('has no file to read for something that is not there', async () => {
    const { service } = nothingInTheLibrary();

    await expect(service.readDirectFile(MEDIA_ID, null)).resolves.toBeNull();
  });

  it('offers a thumbnail sheet once one has been drawn', async () => {
    const { service } = build();

    await expect(service.trickplay(MEDIA_ID)).resolves.toMatchObject({
      id: 'sheet-1',
      url: '/api/trickplay/sheet-1/thumbnails.vtt',
    });
  });

  it('asks for thumbnails from keyframes only where the operator chose them', async () => {
    const sheet = {
      id: 'sheet-1',
      intervalSeconds: 10,
      tileWidth: 160,
      tileHeight: 90,
      columns: 5,
      rows: 5,
      sheets: [],
      index: 'thumbnails.vtt',
      isReady: true,
    };
    const requestTrickplay = vi.fn((_request: { keyframesOnly?: boolean }) =>
      Promise.resolve(sheet),
    );

    await build({ requestTrickplay }).service.trickplay(MEDIA_ID);
    await build({ requestTrickplay }, undefined, undefined, {
      usesKeyframeThumbnails: () => Promise.resolve(true),
    }).service.trickplay(MEDIA_ID);

    expect(requestTrickplay.mock.calls[0]?.[0]).not.toHaveProperty('keyframesOnly');
    expect(requestTrickplay.mock.calls[1]?.[0]).toMatchObject({ keyframesOnly: true });
  });

  it('offers no sheet while one is still being drawn', async () => {
    const { service } = build({
      requestTrickplay: () =>
        Promise.resolve({
          id: 'sheet-1',
          intervalSeconds: 10,
          tileWidth: 160,
          tileHeight: 90,
          columns: 5,
          rows: 5,
          sheets: [],
          index: 'thumbnails.vtt',
          isReady: false,
        }),
    });

    await expect(service.trickplay(MEDIA_ID)).resolves.toBeNull();
  });

  it('offers no sheet for something that is not there', async () => {
    const { service } = nothingInTheLibrary();

    await expect(service.trickplay(MEDIA_ID)).resolves.toBeNull();
  });

  it('reads a single frame', async () => {
    const readFrame = vi.fn(() => Promise.resolve(new ArrayBuffer(8)));
    const { service } = build({ readFrame });

    await expect(service.readFrame(MEDIA_ID, 12, 320)).resolves.toBeInstanceOf(ArrayBuffer);
    expect(readFrame).toHaveBeenCalledWith({
      inputPath: '/media/arrival.mp4',
      atSeconds: 12,
      width: 320,
    });
  });

  it('has no frame rather than an error when the media service could not draw one', async () => {
    const { service } = build({ readFrame: () => Promise.reject(new Error('no such frame')) });

    await expect(service.readFrame(MEDIA_ID, 12, 320)).resolves.toBeNull();
  });

  it('has no frame for something that is not there', async () => {
    const { service } = nothingInTheLibrary();

    await expect(service.readFrame(MEDIA_ID, 12, 320)).resolves.toBeNull();
  });

  it('reads a preview clip once one has been made', async () => {
    const readPreviewFile = vi.fn(() => Promise.resolve(null));
    const { service } = build({ readPreviewFile });

    await service.readPreview(MEDIA_ID, null);

    expect(readPreviewFile).toHaveBeenCalledWith('clip-1', 'preview.mp4', null);
  });

  it('asks for the clip the regeneration job renders, not one of its own', async () => {
    const requestPreview = vi.fn(() =>
      Promise.resolve({ id: 'clip-1', url: '/clip', isReady: true }),
    );
    const { service } = build(
      { requestPreview },
      {
        item: bilingual,
        path: '/media/arrival.mkv',
        defaultAudioLanguage: 'eng',
        generation: 3,
      },
    );

    await service.readPreview(MEDIA_ID, null);

    expect(requestPreview).toHaveBeenCalledWith({
      ...previewRequestFor(
        { path: '/media/arrival.mkv', audioStreams: bilingual.audioStreams },
        3,
        'eng',
        'high',
      ),
      wait: false,
    });
  });

  it('asks for the clip at the preset the server is set to', async () => {
    const requestPreview = vi.fn(() =>
      Promise.resolve({ id: 'clip-1', url: '/clip', isReady: true }),
    );
    const { service } = build({ requestPreview }, undefined, 'standard');

    await service.readPreview(MEDIA_ID, null);

    expect(requestPreview).toHaveBeenCalledWith(expect.objectContaining({ quality: 'standard' }));
  });

  it('says a preview is being made rather than that there is none', async () => {
    const { service } = build({
      requestPreview: () => Promise.resolve({ id: 'clip-1', url: '/clip', isReady: false }),
    });

    await expect(service.readPreview(MEDIA_ID, null)).resolves.toEqual({ kind: 'pending' });
  });

  it('offers no preview when the media service refused to make one', async () => {
    const { service } = build({ requestPreview: () => Promise.reject(new Error('busy')) });

    await expect(service.readPreview(MEDIA_ID, null)).resolves.toEqual({ kind: 'absent' });
  });

  it('offers no preview for something that is not there', async () => {
    const { service } = nothingInTheLibrary();

    await expect(service.readPreview(MEDIA_ID, null)).resolves.toEqual({ kind: 'absent' });
  });

  it('reads a sheet file straight through', async () => {
    const readTrickplayFile = vi.fn(() => Promise.resolve(null));
    const { service } = build({ readTrickplayFile });

    await service.readTrickplayFile('0123456789abcdef0123456789abcdef', 'sheet-000.jpg');

    expect(readTrickplayFile).toHaveBeenCalledWith(
      '0123456789abcdef0123456789abcdef',
      'sheet-000.jpg',
    );
  });
});

describe('ending and holding a session', () => {
  it('ends one', async () => {
    const stopSession = vi.fn(() => Promise.resolve(true));
    const { service } = build({ stopSession });

    await expect(service.stop('session-1')).resolves.toBe(true);
    expect(stopSession).toHaveBeenCalledWith('session-1', undefined);
  });

  it('names the device letting go, so the media service knows who left', async () => {
    const stopSession = vi.fn(() => Promise.resolve(true));
    const { service } = build({ stopSession });

    await expect(service.stop('session-1', 'tab-1')).resolves.toBe(true);
    expect(stopSession).toHaveBeenCalledWith('session-1', 'tab-1');
  });

  it('says a session is still being watched', async () => {
    const heartbeatSession = vi.fn(() => Promise.resolve(true));
    const { service } = build({ heartbeatSession });

    await expect(service.heartbeat('session-1', false)).resolves.toBe(true);
    expect(heartbeatSession).toHaveBeenCalledWith('session-1', false);
  });
});

describe('the details a conversion has to be told', () => {
  const converting = profile({
    directPlayProfiles: [{ container: 'mp4', videoCodecs: ['vp9'], audioCodecs: ['aac'] }],
  });

  it('counts image subtitles among their own kind, which is what ffmpeg asks for', async () => {
    const withSubtitles = item({
      subtitleStreams: [
        { index: 2, format: 'srt', language: 'eng', isForced: false },
        { index: 3, format: 'pgs', language: 'eng', isForced: false },
      ],
    });

    const { service } = build(
      {},
      {
        item: withSubtitles,
        path: '/media/arrival.mp4',
        defaultAudioLanguage: null,
        generation: 0,
      },
    );

    await expect(service.start(MEDIA_ID, converting, 0)).resolves.toMatchObject({
      kind: 'started',
    });
  });

  it('serves a file with no audio at all as it is', async () => {
    const { service } = build(
      {},
      {
        item: item({ audioStreams: [] }),
        path: '/media/silent.mp4',
        defaultAudioLanguage: null,
        generation: 0,
      },
    );

    await expect(service.start(MEDIA_ID, profile(), 0)).resolves.toMatchObject({
      kind: 'started',
      session: { delivery: { kind: 'direct' } },
    });
  });

  it('takes the first audio stream when the file marks none of them default', async () => {
    const { service } = build(
      {},
      {
        item: item({
          audioStreams: [
            {
              index: 1,
              codec: 'aac',
              channels: 2,
              language: 'eng',
              isDefault: false,
              isAtmos: false,
            },
          ],
        }),
        path: '/media/arrival.mp4',
        defaultAudioLanguage: null,
        generation: 0,
      },
    );

    await expect(service.start(MEDIA_ID, profile(), 0)).resolves.toMatchObject({
      kind: 'started',
      session: { delivery: { kind: 'direct' } },
    });
  });

  it('says the media service failed when it threw something that was not an error', async () => {
    const { service } = build({
      startSession: () =>
        // oxlint-disable-next-line typescript/prefer-promise-reject-errors -- The point of the test: a media service that rejects with something that is not an Error.
        Promise.reject({ why: 'a plain object' }),
    });

    await expect(service.start(MEDIA_ID, converting, 0)).resolves.toEqual({
      kind: 'failed',
      reason: 'The media service failed.',
      problem: 'unknown',
    });
  });
});

describe('playing a copy kept alongside', () => {
  const RENDITION_ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3399';

  const withACopy = {
    item: item({
      container: 'mkv',
      videoCodec: 'hevc',
      width: 3840,
      height: 2160,
      bitrateKbps: 40000,
    }),
    path: '/media/arrival.mkv',
    defaultAudioLanguage: null,
    generation: 0,
    renditions: [
      {
        id: RENDITION_ID,
        item: item({ id: RENDITION_ID, bitrateKbps: 3000 }),
        path: '/media/arrival - 1080p H264.valence.mp4',
      },
    ],
  };

  it('serves the copy as it is where the device plays it untouched, rather than encoding the original', async () => {
    const { service } = build({}, withACopy);

    await expect(service.start(MEDIA_ID, profile(), 0)).resolves.toMatchObject({
      kind: 'started',
      session: {
        delivery: {
          kind: 'direct',
          url: `/api/media/${MEDIA_ID}/file?rendition=${RENDITION_ID}`,
        },
      },
    });
  });

  it('draws a subtitle the film carries from the film itself, since a kept copy carries none', async () => {
    const withASubtitle = {
      ...withACopy,
      item: {
        ...withACopy.item,
        subtitleStreams: [{ index: 2, format: 'ass' as const, language: 'en', isForced: false }],
      },
    };
    const started: SessionSpec[] = [];
    const { service } = build(
      {
        startSession: (spec) => {
          started.push(spec);

          return Promise.resolve({
            id: 'session-1',
            manifest: 'index.m3u8',
            encodesVideo: true,
            encodedForKeyframes: false,
            reuse: 'none' as const,
          });
        },
      },
      withASubtitle,
      undefined,
      {
        subtitles: {
          list: () =>
            Promise.resolve([
              {
                id: 'own',
                language: 'en',
                label: 'English',
                format: 'ass',
                isForced: false,
                isHearingImpaired: false,
                delivery: 'text' as const,
                streamIndex: 2,
              },
            ]),
        },
      },
    );

    const outcome = await service.start(
      MEDIA_ID,
      profile(),
      0,
      undefined,
      undefined,
      undefined,
      undefined,
      true,
      undefined,
      'own',
    );

    expect(outcome).toMatchObject({
      kind: 'started',
      session: { plan: { subtitles: { kind: 'burnIn', streamIndex: 2 } } },
    });
    expect(started[0]?.inputPath).toBe('/media/arrival.mkv');
  });

  describe('asked to hear a language only some copies carry', () => {
    const inLanguages = (
      languages: readonly { language: string; isDefault: boolean }[],
    ): MediaItem['audioStreams'] =>
      languages.map(({ language, isDefault }, place) => ({
        index: place + 1,
        codec: 'aac',
        channels: 2,
        language,
        isDefault,
        isAtmos: false,
      }));
    const frenchAndGerman = {
      ...withACopy,
      defaultAudioLanguage: 'en',
      item: {
        ...withACopy.item,
        audioStreams: inLanguages([
          { language: 'fre', isDefault: false },
          { language: 'eng', isDefault: true },
        ]),
      },
      renditions: withACopy.renditions.map((rendition) => ({
        ...rendition,
        item: {
          ...rendition.item,
          audioStreams: inLanguages([
            { language: 'ger', isDefault: true },
            { language: 'eng', isDefault: false },
          ]),
        },
      })),
    };
    const startingWith = (language: string | undefined, isAdaptive = false) => {
      const started: { spec: SessionSpec; variants: readonly SessionSpec[] }[] = [];
      const { service } = build(
        {
          startSession: (spec, _deviceId, variants = []) => {
            started.push({ spec, variants });

            return Promise.resolve({
              id: 'session-1',
              manifest: 'index.m3u8',
              encodesVideo: true,
              encodedForKeyframes: false,
              reuse: 'none' as const,
            });
          },
        },
        frenchAndGerman,
      );

      return {
        started,
        outcome: service.start(
          MEDIA_ID,
          profile(),
          0,
          undefined,
          undefined,
          undefined,
          undefined,
          isAdaptive,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          language,
        ),
      };
    };

    it('plays the copy that carries it, never another copy’s own default', async () => {
      const { started, outcome } = startingWith('fr');

      await expect(outcome).resolves.toMatchObject({
        session: { plan: { audio: { streamIndex: 1 } } },
      });
      expect(started[0]?.spec.inputPath).toBe('/media/arrival.mkv');
      expect(started[0]?.spec).toMatchObject({ audioStreamIndex: 1 });
    });

    it('offers no copy without it beside the stream that carries it', async () => {
      const { started, outcome } = startingWith('fr', true);

      await outcome;

      expect(started[0]?.variants).toEqual([]);
    });

    it('hears the library’s language in a copy where no copy carries the one asked for', async () => {
      const { started, outcome } = startingWith('jpn');

      await expect(outcome).resolves.toMatchObject({
        session: { plan: { audio: { streamIndex: 2 } } },
      });
      expect(started[0]?.spec.inputPath).toBe('/media/arrival - 1080p H264.valence.mp4');
    });
  });

  describe('asked for a track the copies keep in another order', () => {
    const SMALLER_ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3398';
    const inOrder = (
      languages: readonly { language: string; isDefault: boolean }[],
    ): MediaItem['audioStreams'] =>
      languages.map(({ language, isDefault }, place) => ({
        index: place + 1,
        codec: 'aac',
        channels: 2,
        language,
        isDefault,
        isAtmos: false,
      }));
    const reordered = {
      ...withACopy,
      item: {
        ...withACopy.item,
        audioStreams: inOrder([
          { language: 'jpn', isDefault: true },
          { language: 'eng', isDefault: false },
        ]),
      },
      renditions: [
        ...withACopy.renditions.map((rendition) => ({
          ...rendition,
          item: {
            ...rendition.item,
            audioStreams: inOrder([
              { language: 'eng', isDefault: false },
              { language: 'jpn', isDefault: true },
            ]),
          },
        })),
        {
          id: SMALLER_ID,
          item: item({
            id: SMALLER_ID,
            width: 1280,
            height: 720,
            bitrateKbps: 1500,
            audioStreams: inOrder([
              { language: 'eng', isDefault: false },
              { language: 'ger', isDefault: true },
            ]),
          }),
          path: '/media/arrival - 720p H264.valence.mp4',
        },
      ],
    };

    it('streams the track in the same language from the copy played, and from each rung', async () => {
      const started: { spec: SessionSpec; variants: readonly SessionSpec[] }[] = [];
      const { service } = build(
        {
          startSession: (spec, _deviceId, variants = []) => {
            started.push({ spec, variants });

            return Promise.resolve({
              id: 'session-1',
              manifest: 'index.m3u8',
              encodesVideo: false,
              encodedForKeyframes: false,
              reuse: 'none' as const,
            });
          },
        },
        reordered,
      );

      await service.start(MEDIA_ID, profile(), 0, 2, undefined, undefined, undefined, true);

      expect(started[0]?.spec).toMatchObject({
        inputPath: '/media/arrival - 1080p H264.valence.mp4',
        audioStreamIndex: 1,
      });
      expect(started[0]?.variants).toEqual([
        expect.objectContaining({
          inputPath: '/media/arrival - 720p H264.valence.mp4',
          audioStreamIndex: 1,
        }),
      ]);
    });
  });

  describe('held to a limit', () => {
    it('fits the original only where it is within both the quality and the bitrate', async () => {
      const { service } = build({}, withACopy);

      await expect(
        service.fitsLimit(MEDIA_ID, null, { maxQuality: null, maxBitrateKbps: null }),
      ).resolves.toBe(true);
      await expect(
        service.fitsLimit(MEDIA_ID, null, { maxQuality: '1080p', maxBitrateKbps: null }),
      ).resolves.toBe(false);
      await expect(
        service.fitsLimit(MEDIA_ID, null, { maxQuality: null, maxBitrateKbps: 20_000 }),
      ).resolves.toBe(false);
      await expect(
        service.fitsLimit(MEDIA_ID, null, { maxQuality: null, maxBitrateKbps: 50_000 }),
      ).resolves.toBe(true);
    });

    it('fits a copy by its own quality and bitrate, found by its id', async () => {
      const { service } = build({}, withACopy);

      await expect(
        service.fitsLimit(MEDIA_ID, RENDITION_ID, { maxQuality: '1080p', maxBitrateKbps: null }),
      ).resolves.toBe(true);
      await expect(
        service.fitsLimit(MEDIA_ID, RENDITION_ID, { maxQuality: '720p', maxBitrateKbps: null }),
      ).resolves.toBe(false);
      await expect(
        service.fitsLimit(MEDIA_ID, RENDITION_ID, { maxQuality: null, maxBitrateKbps: 2000 }),
      ).resolves.toBe(false);
    });

    describe('streaming adaptively', () => {
      const SMALLER_ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3398';
      const withTwoCopies = {
        ...withACopy,
        renditions: [
          ...withACopy.renditions,
          {
            id: SMALLER_ID,
            item: item({ id: SMALLER_ID, width: 1280, height: 720, bitrateKbps: 1500 }),
            path: '/media/arrival - 720p H264.valence.mp4',
          },
        ],
      };
      const rungsOffered = async (qualityCeiling: QualityStepId | undefined) => {
        const started: { spec: SessionSpec; variants: readonly SessionSpec[] }[] = [];
        const { service } = build(
          {
            startSession: (spec, _deviceId, variants = []) => {
              started.push({ spec, variants });

              return Promise.resolve({
                id: 'session-1',
                manifest: 'index.m3u8',
                encodesVideo: false,
                encodedForKeyframes: false,
                reuse: 'none' as const,
              });
            },
          },
          withTwoCopies,
        );

        const outcome = await service.start(
          MEDIA_ID,
          profile(),
          0,
          undefined,
          '720p',
          undefined,
          undefined,
          true,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          qualityCeiling,
        );

        return {
          outcome,
          rungs: (started[0]?.variants ?? []).map((variant) => variant.inputPath),
        };
      };

      it('offers a copy above the quality asked for as a rung where nothing caps it', async () => {
        const { rungs } = await rungsOffered(undefined);

        expect(rungs).toContain('/media/arrival - 1080p H264.valence.mp4');
      });

      it('offers no rung above the ceiling it is given, so plays the copy within it as it is', async () => {
        const { rungs, outcome } = await rungsOffered('720p');

        expect(rungs).not.toContain('/media/arrival - 1080p H264.valence.mp4');
        expect(outcome).toMatchObject({
          kind: 'started',
          session: {
            delivery: {
              kind: 'direct',
              url: `/api/media/${MEDIA_ID}/file?rendition=${SMALLER_ID}`,
            },
          },
        });
      });
    });
  });

  it('reads the copy at the path the library holds for it', async () => {
    const readFile = vi.fn(() => Promise.resolve(null));
    const { service } = build({ readFile }, withACopy);

    await service.readDirectFile(MEDIA_ID, null, RENDITION_ID);

    expect(readFile).toHaveBeenCalledWith('/media/arrival - 1080p H264.valence.mp4', null);
  });

  it('reads nothing for a copy that is not one of the item’s own', async () => {
    const readFile = vi.fn(() => Promise.resolve(null));
    const { service } = build({ readFile }, withACopy);

    await expect(
      service.readDirectFile(MEDIA_ID, null, '3f2504e0-4f89-41d3-9a0c-0305e82c3398'),
    ).resolves.toBeNull();
    expect(readFile).not.toHaveBeenCalled();
  });
});
