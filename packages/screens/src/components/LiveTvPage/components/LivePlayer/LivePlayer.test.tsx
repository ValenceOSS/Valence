import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { aLiveChannel } from '@ValenceClient/testing/aLiveChannel';
import { liveClockTime } from '@ValenceClient/live/liveClockTime';
import { LivePlayer } from '@ValenceScreens/components/LiveTvPage/components/LivePlayer/LivePlayer';

vi.mock('@ValenceClient/session/useWhatIMayDo', () => ({
  useWhatIMayDo: () => ({ mayAdminister: false, may: () => false }),
}));

const watchLiveChannel = vi.hoisted(() => vi.fn());
const watchLiveRecording = vi.hoisted(() => vi.fn());
const attachShaka = vi.hoisted(() => vi.fn());

vi.mock('@ValenceClient/live/watchLiveChannel', () => ({ watchLiveChannel }));
vi.mock('@ValenceClient/live/watchLiveRecording', () => ({ watchLiveRecording }));
vi.mock('@ValenceScreens/playback/attachShaka', () => ({ attachShaka }));
vi.mock('@ValenceClient/session/isTheServerUp', () => ({
  isTheServerUp: () => Promise.resolve(true),
}));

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
      refusal: {
        message: 'This provider’s only stream is in use on another channel.',
      },
    });

    render(drawn(RECORDING));

    expect(
      await screen.findByText('This provider’s only stream is in use on another channel.'),
    ).toBeInTheDocument();
  });

  it('tunes in again when a stream that was playing is lost, handing it over', async () => {
    type Fault = { category: number; httpStatus: number | null };
    const faults: { say: (fault: Fault) => void } = { say: () => undefined };

    attachShaka.mockImplementation((options: { onFault: (fault: Fault) => void }) => {
      faults.say = options.onFault;

      return Promise.resolve({ detach: () => Promise.resolve() });
    });

    const { container } = render(drawn(null));

    await waitFor(() => {
      expect(attachShaka).toHaveBeenCalled();
    });

    act(() => {
      container.querySelector('video')?.dispatchEvent(new Event('playing'));
      faults.say({ category: 1, httpStatus: 404 });
    });

    await waitFor(() => {
      expect(watchLiveChannel).toHaveBeenCalledTimes(2);
    });
    expect(watchLiveChannel).toHaveBeenLastCalledWith(CHANNEL.id, { channelId: CHANNEL.id });
  });

  it('starts a programme again where it is skipped past what has been made', async () => {
    const { container } = render(drawn(RECORDING));

    await waitFor(() => {
      expect(attachShaka).toHaveBeenCalled();
    });

    act(() => {
      container.querySelector('video')?.dispatchEvent(new Event('playing'));
    });
    fireEvent.click(await screen.findByRole('button', { name: /^Forward \d+ seconds$/ }));

    await waitFor(() => {
      expect(watchLiveRecording).toHaveBeenCalledTimes(2);
    });
    expect(watchLiveRecording).toHaveBeenLastCalledWith(CHANNEL.id, RECORDING, {
      channelId: CHANNEL.id,
      startsAt: RECORDING.startsAt,
      endsAt: RECORDING.endsAt,
    });
  });

  it('waits to be started, taking no stream until somebody asks to watch', async () => {
    const onStart = vi.fn();

    render(
      <LivePlayer
        channel={CHANNEL}
        onNow={null}
        upNext={null}
        now={NOW}
        onToggleFavourite={vi.fn()}
        isWaiting
        onStart={onStart}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: `Watch ${CHANNEL.name}` }));

    expect(onStart).toHaveBeenCalled();
    await act(async () => {
      await Promise.resolve();
    });
    expect(watchLiveChannel).not.toHaveBeenCalled();
  });

  it('tunes in again when a stream that was playing stops for too long', async () => {
    const { container } = render(drawn(null));

    await waitFor(() => {
      expect(attachShaka).toHaveBeenCalled();
    });

    vi.useFakeTimers();

    try {
      const video = container.querySelector('video');

      act(() => {
        video?.dispatchEvent(new Event('playing'));
        video?.dispatchEvent(new Event('waiting'));
      });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(10_000);
      });
    } finally {
      vi.useRealTimers();
    }

    await waitFor(() => {
      expect(watchLiveChannel).toHaveBeenCalledTimes(2);
    });
  });
});
