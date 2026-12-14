import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TrackFacts } from './TrackFacts';
import type { MusicTrack } from '@ValenceContracts/schemas/Music';
import type * as FetchMusic from '@ValenceClient/music/fetchMusic';

const fetchTracksMock = vi.hoisted(() => vi.fn());

vi.mock('@ValenceClient/music/fetchMusic', async () => ({
  ...(await vi.importActual<typeof FetchMusic>('@ValenceClient/music/fetchMusic')),
  fetchTracks: fetchTracksMock,
}));

const SONG: MusicTrack = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  libraryId: '3f2504e0-4f89-41d3-9a0c-0305e82c3302',
  title: 'Opening',
  artists: [{ id: '3f2504e0-4f89-41d3-9a0c-0305e82c3303', name: 'A Band', pictureUrl: null }],
  album: {
    id: '3f2504e0-4f89-41d3-9a0c-0305e82c3304',
    title: 'First Album',
    hasArtwork: false,
    releaseGroupId: null,
  },
  discNumber: 2,
  trackNumber: 3,
  durationSeconds: 245,
  codec: 'flac',
  isLossless: true,
  isExplicit: false,
  bitDepth: 24,
  sampleRate: 96_000,
  bitrateKbps: 2_300,
  hasLyrics: false,
  videoKey: null,
  isFavourite: false,
  loudness: null,
};

const draw = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <TrackFacts mediaId={SONG.id} />
    </QueryClientProvider>,
  );

beforeEach(() => {
  fetchTracksMock.mockReset();
  fetchTracksMock.mockResolvedValue([SONG]);
});

describe('TrackFacts', () => {
  it('says who a song is by, the album it is on, where on it, and how long it runs', async () => {
    draw();

    expect(await screen.findByText('A Band')).toBeInTheDocument();
    expect(screen.getByText('First Album')).toBeInTheDocument();
    expect(screen.getByText('Disc 2, track 3')).toBeInTheDocument();
    expect(screen.getByText('4:05')).toBeInTheDocument();
  });

  it('says how it sounds: its format, depth, rate and bitrate', async () => {
    draw();

    expect(await screen.findByText('FLAC · Lossless')).toBeInTheDocument();
    expect(screen.getByText('24-bit')).toBeInTheDocument();
    expect(screen.getByText('96 kHz')).toBeInTheDocument();
    expect(screen.getByText('2.3 Mbps')).toBeInTheDocument();
  });

  it('numbers a track on an album of one disc without naming the disc', async () => {
    fetchTracksMock.mockResolvedValue([{ ...SONG, discNumber: 1 }]);
    draw();

    expect(await screen.findByText('3')).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(TrackFacts.displayName).toBe('TrackFacts');
  });
});
