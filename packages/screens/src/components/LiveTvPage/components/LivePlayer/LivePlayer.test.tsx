import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { aLiveChannel } from '@ValenceClient/testing/aLiveChannel';
import { liveClockTime } from '@ValenceClient/live/liveClockTime';
import { LivePlayer } from '@ValenceScreens/components/LiveTvPage/components/LivePlayer/LivePlayer';

const watchLiveChannel = vi.hoisted(() => vi.fn());
const watchLiveRecording = vi.hoisted(() => vi.fn());
const attachShaka = vi.hoisted(() => vi.fn());

vi.mock('@ValenceClient/live/watchLiveChannel', () => ({ watchLiveChannel }));
vi.mock('@ValenceClient/live/watchLiveRecording', () => ({ watchLiveRecording }));
vi.mock('@ValenceScreens/playback/attachShaka', () => ({ attachShaka }));

const CHANNEL = aLiveChannel({ archiveDays: 3 });

const RECORDING = {
  startsAt: new Date(2026, 11, 4, 9).toISOString(),
  endsAt: new Date(2026, 11, 4, 10).toISOString(),
  title: 'Breakfast',
  description: 'The morning’s news.',
};

const NOW = new Date(2026, 11, 4, 15).getTime();

const drawn = (recording: typeof RECORDING | null) => (
  <LivePlayer
    channel={CHANNEL}
    onNow={null}
    upNext={null}
    now={NOW}
    onToggleFavourite={vi.fn()}
    recording={recording}
  />
);

describe('LivePlayer', () => {
  beforeEach(() => {
    watchLiveChannel.mockReset();
    watchLiveRecording.mockReset();
    attachShaka.mockReset();
    watchLiveChannel.mockResolvedValue({ value: { manifestUrl: '/live.m3u8' }, refusal: null });
    watchLiveRecording.mockResolvedValue({
      value: { manifestUrl: '/recording.m3u8' },
      refusal: null,
    });
    attachShaka.mockResolvedValue({ detach: () => Promise.resolve() });
  });

  it('plays an earlier programme from its start, saying when it was on', async () => {
    render(drawn(RECORDING));

    await waitFor(() => {
      expect(watchLiveRecording).toHaveBeenCalledWith(CHANNEL.id, RECORDING, null);
    });
    expect(watchLiveChannel).not.toHaveBeenCalled();
    expect(screen.getByRole('heading', { name: 'Breakfast' })).toBeInTheDocument();
    expect(
      screen.getByText(
        `Today, ${liveClockTime(RECORDING.startsAt)} – ${liveClockTime(RECORDING.endsAt)}`,
      ),
    ).toBeInTheDocument();
  });

  it('names what it played before when it goes back to live', async () => {
    const { rerender } = render(drawn(RECORDING));

    await waitFor(() => {
      expect(attachShaka).toHaveBeenCalled();
    });

    rerender(drawn(null));

    await waitFor(() => {
      expect(watchLiveChannel).toHaveBeenCalledWith(CHANNEL.id, {
        channelId: CHANNEL.id,
        startsAt: RECORDING.startsAt,
        endsAt: RECORDING.endsAt,
      });
    });
  });

  it('says why a recording could not be played', async () => {
    watchLiveRecording.mockResolvedValue({
      value: null,
      refusal: { message: 'The provider’s only stream is in use on another channel.' },
    });

    render(drawn(RECORDING));

    expect(
      await screen.findByText('The provider’s only stream is in use on another channel.'),
    ).toBeInTheDocument();
  });
});
