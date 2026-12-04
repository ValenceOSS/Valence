import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { aLiveChannel } from '@ValenceClient/testing/aLiveChannel';
import { liveClockTime } from '@ValenceClient/live/liveClockTime';
import { CatchUpList } from '@ValenceScreens/components/LiveTvPage/components/CatchUpList/CatchUpList';

const readFromServer = vi.hoisted(() => vi.fn());

vi.mock('@ValenceClient/query/readFromServer', () => ({ readFromServer }));

const NOW = new Date(2026, 11, 4, 15).getTime();

const recording = (hour: number, title: string) => ({
  startsAt: new Date(2026, 11, 4, hour).toISOString(),
  endsAt: new Date(2026, 11, 4, hour + 1).toISOString(),
  title,
  description: null,
});

const drawn = (playing: ReturnType<typeof recording> | null = null) => {
  const onPlay = vi.fn();
  const onBackToLive = vi.fn();

  render(
    <QueryClientProvider client={new QueryClient()}>
      <CatchUpList
        channel={aLiveChannel({ archiveDays: 3 })}
        now={NOW}
        playing={playing}
        onPlay={onPlay}
        onBackToLive={onBackToLive}
      />
    </QueryClientProvider>,
  );

  return { onPlay, onBackToLive };
};

describe('CatchUpList', () => {
  beforeEach(() => {
    readFromServer.mockReset();
  });

  it('lists the channel’s earlier programmes by day and plays the one chosen', async () => {
    readFromServer.mockResolvedValue({
      recordings: [recording(13, 'Lunchtime news'), recording(9, 'Breakfast')],
    });
    const { onPlay } = drawn();

    expect(await screen.findByText('Today')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Breakfast/ }));

    expect(onPlay).toHaveBeenCalledWith(recording(9, 'Breakfast'));
    expect(screen.queryByRole('button', { name: 'Back to live' })).not.toBeInTheDocument();
  });

  it('says when each programme ran and what it was about', async () => {
    readFromServer.mockResolvedValue({
      recordings: [{ ...recording(9, 'Breakfast'), description: 'The morning’s news.' }],
    });
    drawn();

    const { startsAt, endsAt } = recording(9, 'Breakfast');

    expect(
      await screen.findByText(`${liveClockTime(startsAt)} – ${liveClockTime(endsAt)}`),
    ).toBeInTheDocument();
    expect(screen.getByText('The morning’s news.')).toBeInTheDocument();
  });

  it('marks the programme playing and offers the way back to live', async () => {
    readFromServer.mockResolvedValue({ recordings: [recording(9, 'Breakfast')] });
    const { onBackToLive } = drawn(recording(9, 'Breakfast'));

    expect(await screen.findByRole('button', { name: /Breakfast/ })).toHaveAttribute(
      'aria-current',
      'true',
    );

    await userEvent.click(screen.getByRole('button', { name: 'Back to live' }));

    expect(onBackToLive).toHaveBeenCalled();
  });

  it('says when there is nothing to catch up on yet', async () => {
    readFromServer.mockResolvedValue({ recordings: [] });
    drawn();

    expect(await screen.findByText('Nothing to catch up on yet.')).toBeInTheDocument();
  });
});
