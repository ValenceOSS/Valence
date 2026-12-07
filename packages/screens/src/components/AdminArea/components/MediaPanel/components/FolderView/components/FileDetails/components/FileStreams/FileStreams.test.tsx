import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FileStreams } from './FileStreams';
import type { MediaDetail } from '@ValenceContracts/schemas/Library';
import type * as FetchLibrary from '@ValenceClient/library/fetchLibrary';

const fetchMediaDetailMock = vi.hoisted(() => vi.fn());

vi.mock('@ValenceClient/library/fetchLibrary', async () => ({
  ...(await vi.importActual<typeof FetchLibrary>('@ValenceClient/library/fetchLibrary')),
  fetchMediaDetail: fetchMediaDetailMock,
}));

const ARRIVAL: MediaDetail = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  libraryId: '3f2504e0-4f89-41d3-9a0c-0305e82c3302',
  title: 'Arrival',
  year: 2016,
  container: 'matroska,webm',
  durationSeconds: 6960,
  videoCodec: 'hevc',
  videoRange: 'HDR10',
  videoBitDepth: 10,
  videoFrameRate: 23.976023976,
  canCopySegments: true,
  videoIsInterlaced: false,
  width: 3840,
  height: 2160,
  bitrateKbps: 18_400,
  audioStreams: [
    {
      index: 1,
      codec: 'eac3',
      channels: 6,
      sampleRate: 48_000,
      bitrateKbps: 768,
      language: 'eng',
      isDefault: true,
      isAtmos: true,
    },
    { index: 2, codec: 'aac', channels: 2, language: 'fre', isDefault: false, isAtmos: false },
  ],
  subtitleStreams: [
    { index: 3, format: 'srt', language: 'eng', isForced: false },
    { index: 4, format: 'pgs', language: 'eng', isForced: true },
  ],
  addedAt: '2026-01-01T00:00:00.000Z',
  metadata: { hasPoster: false, hasBackdrop: false, hasLogo: false },
};

const draw = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <FileStreams mediaId={ARRIVAL.id} />
    </QueryClientProvider>,
  );

beforeEach(() => {
  fetchMediaDetailMock.mockReset();
  fetchMediaDetailMock.mockResolvedValue(ARRIVAL);
});

describe('FileStreams', () => {
  it('says nothing until the library’s reading of the file has arrived', () => {
    fetchMediaDetailMock.mockReturnValue(new Promise(() => undefined));
    draw();

    expect(screen.queryByText('Video')).not.toBeInTheDocument();
  });

  it('describes the picture: its quality, codec, size, frame rate, bitrate and length', async () => {
    draw();

    expect(await screen.findByText('4K')).toBeInTheDocument();
    expect(screen.getByText('HDR10')).toBeInTheDocument();
    expect(screen.getByText('HEVC · 10-bit')).toBeInTheDocument();
    expect(screen.getByText('3840×2160')).toBeInTheDocument();
    expect(screen.getByText('23.976 fps')).toBeInTheDocument();
    expect(screen.getByText('18.4 Mbps')).toBeInTheDocument();
    expect(screen.getByText('1:56:00')).toBeInTheDocument();
  });

  it('says plainly where a picture has no HDR', async () => {
    fetchMediaDetailMock.mockResolvedValue({ ...ARRIVAL, videoRange: 'SDR' });
    draw();

    expect(await screen.findByText('None')).toBeInTheDocument();
  });

  it('names what a Dolby Vision picture falls back to on a screen that cannot show it', async () => {
    fetchMediaDetailMock.mockResolvedValue({
      ...ARRIVAL,
      videoRange: 'DolbyVision',
      videoRangeBase: 'HDR10',
    });
    draw();

    expect(await screen.findByText('Dolby Vision, with HDR10 as a fallback')).toBeInTheDocument();
  });

  it('gives a slow file’s bitrate in kilobits rather than a tenth of a megabit', async () => {
    fetchMediaDetailMock.mockResolvedValue({ ...ARRIVAL, bitrateKbps: 64 });
    draw();

    expect(await screen.findByText('64 kbps')).toBeInTheDocument();
  });

  it('gives each sound track a section of its own, marking the one played first', async () => {
    draw();

    const first = (await screen.findByText('Audio 1')).closest('section') ?? document.body;
    const second = screen.getByText('Audio 2').closest('section') ?? document.body;

    expect(within(first).getByText('Default')).toBeInTheDocument();
    expect(within(first).getByText('English')).toBeInTheDocument();
    expect(within(first).getByText('Dolby Digital+ · Dolby Atmos')).toBeInTheDocument();
    expect(within(first).getByText('5.1')).toBeInTheDocument();
    expect(within(first).getByText('48 kHz')).toBeInTheDocument();
    expect(within(first).getByText('768 kbps')).toBeInTheDocument();
    expect(within(second).queryByText(/kbps|Mbps/)).not.toBeInTheDocument();
    expect(within(second).queryByText('Default')).not.toBeInTheDocument();
    expect(within(second).getByText('Stereo')).toBeInTheDocument();
  });

  it('heads a file’s only sound track plainly, with no number and no default mark', async () => {
    fetchMediaDetailMock.mockResolvedValue({
      ...ARRIVAL,
      audioStreams: ARRIVAL.audioStreams.slice(0, 1),
    });
    draw();

    expect(await screen.findByText('Audio')).toBeInTheDocument();
    expect(screen.queryByText('Default')).not.toBeInTheDocument();
  });

  it('lists every subtitle track by language and format, marking a forced one', async () => {
    draw();

    const tracks = within(
      (await screen.findByText('Subtitles')).closest('section') ?? document.body,
    ).getAllByRole('listitem');

    expect(tracks[0]).toHaveTextContent('SRT');
    expect(tracks[1]).toHaveTextContent('PGS');
    expect(tracks[1]).toHaveTextContent('Forced');
  });

  it('leaves out the sound and subtitle sections where a file has neither', async () => {
    fetchMediaDetailMock.mockResolvedValue({ ...ARRIVAL, audioStreams: [], subtitleStreams: [] });
    draw();

    expect(await screen.findByText('Video')).toBeInTheDocument();
    expect(screen.queryByText(/^Audio/)).not.toBeInTheDocument();
    expect(screen.queryByText('Subtitles')).not.toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(FileStreams.displayName).toBe('FileStreams');
  });
});
