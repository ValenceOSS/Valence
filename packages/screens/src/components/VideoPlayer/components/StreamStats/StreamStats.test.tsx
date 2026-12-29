import { verbatimMessage } from '@ValenceI18n/verbatimMessage';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { StreamStats } from './StreamStats';
import type { PlaybackHealth, StreamStatsProps } from './StreamStats.types';
import type { PlaybackPlan, Reason } from '@ValenceContracts/schemas/PlaybackPlan';
import type { MediaDetail } from '@ValenceContracts/schemas/Library';

vi.mock('@ValenceScreens/playback/readEngineSupport', () => ({
  readEngineSupport: () =>
    Promise.resolve({
      videoCodecs: [],
      tenBitVideoCodecs: ['hevc'],
      remuxVideoCodecs: [],
      remuxTenBitVideoCodecs: ['hevc'],
      toneMappedCodecs: [],
      toneMappingChecks: { hevc: { outcome: 'changed', grey: 97 } },
      audioCodecs: ['aac'],
    }),
}));

const reason: Reason = {
  code: 'VideoCodecNotSupported',
  detail: verbatimMessage('Client does not support hevc'),
};

const plan: PlaybackPlan = {
  mediaId: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  container: { kind: 'remux', target: 'mp4', reason },
  video: {
    kind: 'transcode',
    codec: 'h264',
    range: 'SDR',
    maxBitrateKbps: 8000,
    maxWidth: 1920,
    maxHeight: 1080,
    reason,
  },
  audio: {
    kind: 'transcode',
    streamIndex: 1,
    codec: 'aac',
    channels: 2,
    maxBitrateKbps: 192,
    reason,
  },
  subtitles: { kind: 'none', reason },
};

const detail: MediaDetail = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  libraryId: '3f2504e0-4f89-41d3-9a0c-0305e82c3302',
  title: 'Arrival',
  year: 2016,
  container: 'mkv',
  durationSeconds: 7200,
  videoCodec: 'hevc',
  videoRange: 'HDR10',
  videoBitDepth: 8,
  canCopySegments: true,
  videoIsInterlaced: false,
  width: 1920,
  height: 1040,
  bitrateKbps: 3308,
  audioStreams: [
    { index: 1, codec: 'aac', channels: 6, language: 'eng', isDefault: true, isAtmos: false },
  ],
  subtitleStreams: [{ index: 2, format: 'srt', language: 'eng', isForced: false }],
  addedAt: '2026-01-01T00:00:00.000Z',
  metadata: { hasPoster: false, hasBackdrop: false, hasLogo: false },
};

const health: PlaybackHealth = {
  positionSeconds: 65,
  frameSeconds: 0,
  streamFromSeconds: 0,
  bufferedAheadSeconds: 12.25,
  encodedSeconds: 240,
  droppedFrames: 4,
  decodedFrames: 900,
  presentedWidth: 1920,
  presentedHeight: 1040,
};

const delivered = {
  videoCodec: 'avc1.640028',
  audioCodec: 'mp4a.40.2',
  mimeType: 'video/mp2t',
  width: 1920,
  height: 1040,
  frameRate: 23.976,
  bitrateKbps: 14833,
  audioSampleRate: 48000,
  audioChannels: 2,
};

const draw = (overrides: Partial<StreamStatsProps> = {}) => {
  const props: StreamStatsProps = {
    delivered,
    media: { id: 'media-1', title: 'Arrival', durationSeconds: 7200 },
    session: {
      sessionId: 'abc',
      delivery: {
        kind: 'hls',
        manifestUrl: '/api/playback/session/abc/index.m3u8',
        dashUrl: null,
      },
      mode: 'Transcode',
      plan,
      warnings: [],
      reuse: 'none',
      keptCopies: [],
    },
    detail,
    health,
    sessionStartSeconds: 0,
    onClose: vi.fn(),
    ...overrides,
  };

  render(<StreamStats {...props} />);

  return props;
};

describe('StreamStats', () => {
  it('says how the browser’s own player is keeping up, where it is the one playing', () => {
    draw({
      engine: {
        route: 'webgpu',
        gpu: 'apple metal-3',
        hdrSignal: 'pq',
        isHdrFilm: true,
        filmPeakNits: 4000,
        container: 'video/x-matroska',
        sound: 'opus',
        soundChannels: 8,
        decodedFrames: 1440,
        drawnFrames: 1432,
        skippedFrames: 8,
        decodedAheadSeconds: 0.125,
      },
    });

    expect(screen.getByText('Valence WebGPU (Mediabunny + WebCodecs)')).toBeInTheDocument();
    expect(screen.getByText('apple metal-3')).toBeInTheDocument();
    expect(screen.getByText('PQ to SDR, BT.2390')).toBeInTheDocument();
    expect(screen.getByText('4,000 nits, mapped from 1,000')).toBeInTheDocument();
    expect(screen.getByText('Decoded here, encoded again as opus 8ch')).toBeInTheDocument();
  });

  it('says a file repackaged in the browser is shown by the media element', () => {
    draw({
      delivered: { ...delivered, bitrateKbps: null },
      engine: {
        route: 'remux',
        gpu: null,
        hdrSignal: null,
        isHdrFilm: false,
        filmPeakNits: null,
        container: 'video/x-matroska; codecs="hev1"',
        sound: 'carried',
        soundChannels: 6,
        decodedFrames: 0,
        drawnFrames: 0,
        skippedFrames: 0,
        decodedAheadSeconds: null,
      },
    });

    expect(screen.getByText('Mediabunny → Media Source → <video>')).toBeInTheDocument();
    expect(screen.getByText('video/x-matroska → video/mp4')).toBeInTheDocument();
    expect(screen.queryByText('GPU')).not.toBeInTheDocument();
    expect(screen.getByText('Carried as it is')).toBeInTheDocument();
    expect(screen.queryByText('Frames drawn')).not.toBeInTheDocument();
    expect(screen.getByText(/3,308/)).toBeInTheDocument();
  });

  it('says why Valence’s own tone mapping was not used, where the browser tone maps an HDR film', async () => {
    draw({
      engine: {
        route: 'remux',
        gpu: null,
        hdrSignal: null,
        isHdrFilm: true,
        filmPeakNits: null,
        container: 'video/x-matroska',
        sound: 'carried',
        soundChannels: 6,
        decodedFrames: 0,
        drawnFrames: 0,
        skippedFrames: 0,
        decodedAheadSeconds: null,
      },
    });

    expect(screen.getByText('By the browser')).toBeInTheDocument();
    expect(
      await screen.findByText('Not used: its test grey came back as 97, not 128'),
    ).toBeInTheDocument();
  });

  it('shows a handle to drag it by only where it can be dragged', () => {
    draw();

    const still = document.querySelectorAll('header .valence-icon').length;

    cleanup();
    draw({ onGrab: vi.fn() });

    expect(document.querySelectorAll('header .valence-icon').length).toBe(still + 1);
  });

  it('names Shaka as the player for a stream the server makes', () => {
    draw();

    expect(screen.getByText('Shaka Player (HLS)')).toBeInTheDocument();
  });

  it('names DASH as the format where this device asked for it and the server wrote one', () => {
    window.localStorage.setItem('valence.playback', JSON.stringify({ streamingFormat: 'dash' }));

    draw({
      session: {
        sessionId: 'abc',
        delivery: {
          kind: 'hls',
          manifestUrl: '/api/playback/session/abc/index.m3u8',
          dashUrl: '/api/playback/session/abc/manifest.mpd',
        },
        mode: 'Transcode',
        plan,
        warnings: [],
        reuse: 'none',
        keptCopies: [],
      },
    });

    expect(screen.getByText('Shaka Player (DASH)')).toBeInTheDocument();
    window.localStorage.clear();
  });

  it('shows no browser player card where the browser is not the one playing', () => {
    draw();

    expect(screen.queryByText('Renderer')).not.toBeInTheDocument();
  });

  it('names itself so it can be found and dismissed', () => {
    draw();

    expect(screen.getByRole('region', { name: 'Stats for nerds' })).toBeInTheDocument();
  });

  it('reports the session and how it is being delivered', () => {
    draw();

    expect(screen.getByTitle('abc')).toBeInTheDocument();
    expect(screen.getByText('HLS')).toBeInTheDocument();
    expect(screen.getByTitle('/api/playback/session/abc/index.m3u8')).toBeInTheDocument();
  });

  it('reports the decision on every axis with the reason behind it', () => {
    draw();

    expect(screen.getByText('remux')).toBeInTheDocument();
    expect(screen.getAllByText('transcode')).toHaveLength(2);
    expect(screen.getByText('none')).toBeInTheDocument();
    expect(screen.getAllByText('Client does not support hevc')).toHaveLength(4);
  });

  it('shows the resolution and bitrate ceiling a video transcode is targeting', () => {
    draw();

    expect(screen.getByText('1920×1080 · 8000 kbps')).toBeInTheDocument();
  });

  it('shows the bitrate ceiling an audio transcode is targeting', () => {
    draw();

    expect(screen.getByText('192 kbps')).toBeInTheDocument();
  });

  it('shows no ceiling for an axis that passes through', () => {
    draw({
      session: {
        sessionId: 'abc',
        delivery: { kind: 'direct', url: '/api/playback/media-1/file' },
        mode: 'DirectPlay',
        plan: {
          ...plan,
          video: { kind: 'passthrough', reason },
          audio: { kind: 'passthrough', streamIndex: 1, reason },
        },
        warnings: [],
        reuse: null,
        keptCopies: [],
      },
    });

    expect(screen.queryByText('192 kbps')).not.toBeInTheDocument();
    expect(screen.queryByText(/8000 kbps/)).not.toBeInTheDocument();
  });

  it('reports what the source actually is', () => {
    draw();

    expect(screen.getByText('hevc 1920×1040')).toBeInTheDocument();
    expect(screen.getByText('HDR10')).toBeInTheDocument();
    expect(screen.getByText('aac 6ch eng')).toBeInTheDocument();
  });

  it('reports how many frames the browser is dropping', () => {
    draw();

    expect(screen.getByText('Dropped').nextElementSibling).toHaveTextContent('4 / 900');
  });

  it('shows a dash for frames nobody counted rather than claiming none were dropped', () => {
    draw({ health: { ...health, droppedFrames: null, decodedFrames: null } });

    expect(screen.getByText('Dropped').nextElementSibling).toHaveTextContent('—');
  });

  it('reports how much is buffered and how much exists', () => {
    draw();

    expect(screen.getByText('12.3s')).toBeInTheDocument();
    expect(screen.getByText('240.0s')).toBeInTheDocument();
  });

  it('reports where in the film a seeked session starts', () => {
    draw({ sessionStartSeconds: 3600 });

    expect(screen.getByText('1:00:00')).toBeInTheDocument();
  });

  it('says what it does not know yet rather than showing blanks', () => {
    draw({ session: null, detail: null });

    expect(screen.getByText('Mode').nextElementSibling).toHaveTextContent('—');
    expect(screen.getAllByText('deciding')).toHaveLength(4);
    expect(screen.getByText('Range').nextElementSibling).toHaveTextContent('—');
  });

  it('says a transcode is being made now where nothing was reused', () => {
    draw();

    expect(screen.getByText('No — this transcode is running now')).toBeInTheDocument();
  });

  it('says when the whole transcode was already on disk', () => {
    draw({
      session: {
        sessionId: 'abc',
        delivery: {
          kind: 'hls',
          manifestUrl: '/api/playback/session/abc/index.m3u8',
          dashUrl: null,
        },
        mode: 'Transcode',
        plan,
        warnings: [],
        reuse: 'whole',
        keptCopies: [],
      },
    });

    expect(screen.getByText('Yes — the whole transcode was already done')).toBeInTheDocument();
  });

  it('leaves the reuse question blank for a stream nothing transcodes', () => {
    draw({
      session: {
        sessionId: 'abc',
        delivery: { kind: 'direct', url: '/api/playback/media-1/file' },
        mode: 'DirectPlay',
        plan,
        warnings: [],
        reuse: null,
        keptCopies: [],
      },
    });

    expect(screen.getByText('Reused').nextElementSibling).toHaveTextContent('—');
  });

  it('surfaces warnings the server attached to the session', () => {
    draw({
      session: {
        sessionId: 'abc',
        delivery: { kind: 'direct', url: '/api/playback/media-1/file' },
        mode: 'DirectPlay',
        plan,
        warnings: [verbatimMessage('This server cannot tone map HDR to SDR.')],
        reuse: null,
        keptCopies: [],
      },
    });

    expect(screen.getByText(/cannot tone map/)).toBeInTheDocument();
  });

  it('closes on request', async () => {
    const user = userEvent.setup();
    const props = draw();

    await user.click(screen.getByRole('button', { name: 'Close stats' }));

    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it('lets whatever holds it be dragged by its head', () => {
    const onGrab = vi.fn();

    draw({ onGrab });

    fireEvent.pointerDown(screen.getByRole('heading', { name: 'Stats for nerds' }));

    expect(onGrab).toHaveBeenCalledTimes(1);
  });

  it('does not take hold when the close button is pressed, which is not a handle', () => {
    const onGrab = vi.fn();

    draw({ onGrab });

    fireEvent.pointerDown(screen.getByRole('button', { name: 'Close stats' }));

    expect(onGrab).not.toHaveBeenCalled();
  });

  it('shows no handle where nothing can drag it', () => {
    draw();

    expect(screen.getByRole('heading', { name: 'Stats for nerds' }).parentElement).not.toHaveClass(
      'cursor-grab',
    );
  });

  it('sets a display name so devtools can identify it', () => {
    expect(StreamStats.displayName).toBe('StreamStats');
  });
});
