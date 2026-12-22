import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { aLiveChannel } from '@ValenceClient/testing/aLiveChannel';
import { channelTagsOf } from '@ValenceClient/live/channelTagsOf';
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

  it('says over the picture what is on, its hours and what follows, and opens catch-up', () => {
    const programme = (title: string, from: number, to: number) => ({
      channelId: CHANNEL.id,
      startsAt: new Date(2026, 11, 4, from).toISOString(),
      endsAt: new Date(2026, 11, 4, to).toISOString(),
      title,
      subtitle: null,
      description: null,
      category: null,
    });
    const onNow = programme('Afternoon Live', 14, 16);
    const upNext = programme('Evening News', 16, 17);
    const onCatchUp = vi.fn();

    render(
      <LivePlayer
        channel={CHANNEL}
        onNow={onNow}
        upNext={upNext}
        now={NOW}
        onToggleFavourite={vi.fn()}
        isWaiting
        onCatchUp={onCatchUp}
      />,
    );

    expect(screen.getByRole('region', { name: 'Afternoon Live' })).toBeInTheDocument();
    const said = [
      channelTagsOf(CHANNEL.name).name,
      `${liveClockTime(onNow.startsAt)} – ${liveClockTime(onNow.endsAt)}`,
      `Next at ${liveClockTime(upNext.startsAt)}: Evening News`,
    ].join(' · ');

    expect(
      screen.getAllByText(said).filter((node) => node.closest('[hidden]') === null),
    ).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Catch up' }));
    expect(onCatchUp).toHaveBeenCalledOnce();
  });

  it('plays an earlier programme from its start, named by it', async () => {
    render(drawn(RECORDING));

    await waitFor(() => {
      expect(watchLiveRecording).toHaveBeenCalledWith(CHANNEL.id, RECORDING, null);
    });
    expect(watchLiveChannel).not.toHaveBeenCalled();
    expect(screen.getByRole('region', { name: 'Breakfast' })).toBeInTheDocument();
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

    container.querySelector('video')?.dispatchEvent(new Event('playing'));
    faults.say({ category: 1, httpStatus: 404 });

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

    container.querySelector('video')?.dispatchEvent(new Event('playing'));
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

      video?.dispatchEvent(new Event('playing'));
      video?.dispatchEvent(new Event('waiting'));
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
