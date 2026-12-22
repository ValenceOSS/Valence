import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { aLiveChannel } from '@ValenceClient/testing/aLiveChannel';
import { channelTagsOf } from '@ValenceClient/live/channelTagsOf';
import { liveClockTime } from '@ValenceClient/live/liveClockTime';
import { LiveProgrammeDetails } from './LiveProgrammeDetails';

const NOW = new Date(2026, 11, 4, 15).getTime();

const programme = (title: string, from: number, to: number) => ({
  channelId: aLiveChannel().id,
  startsAt: new Date(2026, 11, 4, from).toISOString(),
  endsAt: new Date(2026, 11, 4, to).toISOString(),
  title,
  subtitle: null,
  description: `All about ${title}.`,
  category: null,
});

describe('LiveProgrammeDetails', () => {
  it('shows what is on now, its hours, what it is about and what follows', () => {
    const onNow = programme('Afternoon Live', 14, 16);
    const upNext = programme('Evening News', 16, 17);

    render(
      <LiveProgrammeDetails channel={aLiveChannel()} onNow={onNow} upNext={upNext} now={NOW} />,
    );

    expect(screen.getByRole('heading', { name: 'Afternoon Live' })).toBeInTheDocument();
    expect(
      screen.getByText(`${liveClockTime(onNow.startsAt)} – ${liveClockTime(onNow.endsAt)}`),
    ).toBeInTheDocument();
    expect(screen.getByText('All about Afternoon Live.')).toBeInTheDocument();
    expect(
      screen.getByText(`Next at ${liveClockTime(upNext.startsAt)}: Evening News`),
    ).toBeInTheDocument();
  });

  it('says the day and hours of an earlier programme being caught up on', () => {
    const recording = {
      startsAt: new Date(2026, 11, 4, 8).toISOString(),
      endsAt: new Date(2026, 11, 4, 9).toISOString(),
      title: 'Breakfast',
      description: null,
    };

    render(
      <LiveProgrammeDetails
        channel={aLiveChannel()}
        onNow={null}
        upNext={programme('Evening News', 16, 17)}
        now={NOW}
        recording={recording}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Breakfast' })).toBeInTheDocument();
    expect(
      screen.getByText(
        `Today, ${liveClockTime(recording.startsAt)} – ${liveClockTime(recording.endsAt)}`,
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Next at/u)).not.toBeInTheDocument();
  });

  it('names the channel alone when nothing is known of what is on', () => {
    const channel = aLiveChannel();

    render(<LiveProgrammeDetails channel={channel} onNow={null} upNext={null} now={NOW} />);

    expect(
      screen.getByRole('heading', { name: channelTagsOf(channel.name).name }),
    ).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(LiveProgrammeDetails.displayName).toBe('LiveProgrammeDetails');
  });
});
