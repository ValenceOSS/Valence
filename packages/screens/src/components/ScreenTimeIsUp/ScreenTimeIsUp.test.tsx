import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ScreenTimeStanding } from '@ValenceContracts/schemas/ScreenTime';
import { ScreenTimeIsUp } from './ScreenTimeIsUp';

const fetchMock = vi.fn<(input: string, init?: RequestInit) => Promise<Response>>();

const standing = (changes: Partial<ScreenTimeStanding> = {}): ScreenTimeStanding => ({
  state: 'up',
  allowanceSeconds: 3600,
  usedSeconds: 3600,
  leftSeconds: 0,
  bedtime: null,
  secondsUntilChange: 3600,
  mayAskForMore: true,
  ...changes,
});

const draw = (shown: ScreenTimeStanding = standing()) => {
  const onSwitchProfile = vi.fn();
  const cache = new QueryClient();
  const readAgain = vi.spyOn(cache, 'invalidateQueries');

  render(
    <QueryClientProvider client={cache}>
      <ScreenTimeIsUp standing={shown} watcher={null} onSwitchProfile={onSwitchProfile} />
    </QueryClientProvider>,
  );

  return { onSwitchProfile, readAgain, actor: userEvent.setup({ delay: null }) };
};

beforeEach(() => {
  fetchMock.mockReset().mockResolvedValue(new Response(null, { status: 204 }));
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('ScreenTimeIsUp', () => {
  it('says the day’s screen time is used, and offers to switch profile', async () => {
    const { onSwitchProfile, actor } = draw();

    expect(screen.getByRole('heading', { name: 'That’s it for today' })).toBeInTheDocument();
    expect(screen.getByText('Screen time starts again tomorrow.')).toBeInTheDocument();

    await actor.click(screen.getByRole('button', { name: 'Switch profile' }));

    expect(onSwitchProfile).toHaveBeenCalled();
  });

  it('says when bedtime ends', () => {
    draw(standing({ state: 'bedtime', bedtime: { from: 19 * 60, until: 7 * 60 } }));

    expect(screen.getByRole('heading', { name: 'It’s bedtime' })).toBeInTheDocument();
    expect(screen.getByText(/^Bedtime ends at /u)).toBeInTheDocument();
  });

  it('gives more time with the owner’s PIN', async () => {
    const { readAgain, actor } = draw();

    await actor.click(screen.getByRole('button', { name: 'Add time' }));
    await actor.click(screen.getByRole('button', { name: '30 min' }));
    await actor.type(screen.getByLabelText('Owner’s PIN'), '1234');
    await actor.click(screen.getByRole('button', { name: 'Give the time' }));

    await waitFor(() => {
      expect(readAgain).toHaveBeenCalledWith({ queryKey: ['screenTime'] });
    });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/profiles/screen-time/more',
      expect.objectContaining({ body: JSON.stringify({ minutes: 30, pin: '1234' }) }),
    );
  });

  it('gives a length of its own, chosen in hours and minutes', async () => {
    const { actor } = draw();

    await actor.click(screen.getByRole('button', { name: 'Add time' }));
    await actor.click(screen.getByRole('button', { name: 'Custom' }));
    await actor.click(await screen.findByRole('button', { name: 'Hours' }));
    await actor.click(await screen.findByRole('menuitemradio', { name: '2 h' }));
    await actor.type(screen.getByLabelText('Owner’s PIN'), '1234');
    await actor.click(screen.getByRole('button', { name: 'Give the time' }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/profiles/screen-time/more',
        expect.objectContaining({ body: JSON.stringify({ minutes: 135, pin: '1234' }) }),
      );
    });
  });

  it('puts the choices back as they were when asking is cancelled', async () => {
    const { actor } = draw();

    await actor.click(screen.getByRole('button', { name: 'Add time' }));
    await actor.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(await screen.findByRole('button', { name: 'Add time' })).toBeInTheDocument();
  });

  it('puts the focus back on adding time when asking is cancelled', async () => {
    const { actor } = draw();

    await actor.click(screen.getByRole('button', { name: 'Add time' }));
    await actor.click(screen.getByRole('button', { name: 'Cancel' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Add time' })).toHaveFocus();
    });
  });

  it('starts from fifteen minutes again once a length of its own is cancelled', async () => {
    const { actor } = draw();

    await actor.click(screen.getByRole('button', { name: 'Add time' }));
    await actor.click(screen.getByRole('button', { name: 'Custom' }));
    await actor.click(await screen.findByRole('button', { name: 'Hours' }));
    await actor.click(await screen.findByRole('menuitemradio', { name: '2 h' }));
    await actor.click(screen.getByRole('button', { name: 'Cancel' }));
    await actor.click(await screen.findByRole('button', { name: 'Add time' }));

    expect(await screen.findByRole('button', { name: '15 min' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('says why where the PIN is wrong, and gives nothing', async () => {
    fetchMock.mockResolvedValue(
      Response.json(
        { error: 'That isn’t the right PIN.', code: 'error.profiles.thatPinIsWrong', values: {} },
        { status: 401 },
      ),
    );

    const { readAgain, actor } = draw();

    await actor.click(screen.getByRole('button', { name: 'Add time' }));
    await actor.type(screen.getByLabelText('Owner’s PIN'), '9999');
    await actor.click(screen.getByRole('button', { name: 'Give the time' }));

    expect(await screen.findByText('That isn’t the right PIN.')).toBeInTheDocument();
    expect(readAgain).not.toHaveBeenCalled();
  });

  it('offers no more time where the owner has no PIN to give it with', () => {
    draw(standing({ mayAskForMore: false }));

    expect(screen.queryByRole('button', { name: 'Add time' })).not.toBeInTheDocument();
  });
});
