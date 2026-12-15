import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { SharePanel } from './SharePanel';
import type { Share } from '@ValenceContracts/schemas/Share';

const fetchShares = vi.fn<() => Promise<Share[]>>();
const revokeShare = vi.fn<(shareId: string) => Promise<boolean>>();

vi.mock('@ValenceClient/sharing/fetchShares', () => ({
  fetchShares: () => fetchShares(),
  revokeShare: (shareId: string) => revokeShare(shareId),
}));

const share = (overrides: Partial<Share> = {}): Share => ({
  id: 'share-1',
  kind: 'item',
  mediaId: 'media-1',
  seriesId: null,
  bookId: null,
  artworkMediaId: null,
  title: 'The Thing',
  createdAt: '2026-08-10T09:00:00.000Z',
  expiresAt: null,
  viewCap: null,
  views: 0,
  isRevoked: false,
  episode: null,
  isSpent: false,
  ...overrides,
});

beforeEach(() => {
  fetchShares.mockReset().mockResolvedValue([]);
  revokeShare.mockReset().mockResolvedValue(true);
});

/**
 * Withdraws a link the way a person does: the button on the row, then the confirmation.
 */
const withdraw = async (user: ReturnType<typeof userEvent.setup>, title: string) => {
  await user.click(
    await screen.findByRole('button', { name: `Revoke the share link for ${title}` }),
  );
  await user.click(await screen.findByRole('button', { name: 'Revoke link' }));
};

describe('SharePanel', () => {
  it('holds live links and ended ones in cards of their own', async () => {
    fetchShares.mockResolvedValue([
      share(),
      share({ id: 'share-2', title: 'Old Thing', isRevoked: true, isSpent: true }),
    ]);

    renderInAnAddress(<SharePanel />);

    expect(await screen.findByRole('heading', { name: 'Ended' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Live' })).toBeInTheDocument();
  });

  it('says none are live where every link has ended', async () => {
    fetchShares.mockResolvedValue([share({ isRevoked: true, isSpent: true })]);

    renderInAnAddress(<SharePanel />);

    expect(await screen.findByText('None of your share links are live.')).toBeInTheDocument();
  });

  it('draws the poster of what a link opens', async () => {
    fetchShares.mockResolvedValue([share({ artworkMediaId: 'media-1' })]);

    const { container } = renderInAnAddress(<SharePanel />);

    await screen.findByText('The Thing');

    expect(container.querySelector('img')?.getAttribute('src')).toContain('media-1');
  });

  it('says so where a link has not been opened yet', async () => {
    fetchShares.mockResolvedValue([share()]);

    renderInAnAddress(<SharePanel />);

    expect(await screen.findByText(/Not opened yet/)).toBeInTheDocument();
  });

  it('lists the links this account has handed out', async () => {
    fetchShares.mockResolvedValue([share(), share({ id: 'share-2', title: 'Another Thing' })]);

    renderInAnAddress(<SharePanel />);

    expect(await screen.findByText('The Thing')).toBeInTheDocument();
    expect(screen.getByText('Another Thing')).toBeInTheDocument();
  });

  it('says a link covers a whole series, since that is a different thing to have handed out', async () => {
    fetchShares.mockResolvedValue([share({ kind: 'series', mediaId: null, seriesId: 'series-1' })]);

    renderInAnAddress(<SharePanel />);

    expect(await screen.findByText('Whole series')).toBeInTheDocument();
  });

  it('says a working link is live and what will end it', async () => {
    fetchShares.mockResolvedValue([share()]);

    renderInAnAddress(<SharePanel />);

    expect(await screen.findByText('Until revoked')).toBeInTheDocument();
    expect(screen.getAllByText('Live')).toHaveLength(2);
  });

  it('says what will end a link, whether that is a date or an allowance', async () => {
    fetchShares.mockResolvedValue([
      share({ expiresAt: '2099-01-01T00:00:00.000Z' }),
      share({ id: 'share-2', title: 'Counted Thing', viewCap: 3 }),
    ]);

    renderInAnAddress(<SharePanel />);

    expect(await screen.findByText(/Expires/)).toBeInTheDocument();
    expect(screen.getByText('Until the open limit is reached')).toBeInTheDocument();
  });

  it('tells a withdrawn link apart from one that ran out and one that was used up', async () => {
    fetchShares.mockResolvedValue([
      share({ isRevoked: true, isSpent: true }),
      share({
        id: 'share-2',
        title: 'Expired Thing',
        expiresAt: '2020-01-01T00:00:00.000Z',
        isSpent: true,
      }),
      share({ id: 'share-3', title: 'Spent Thing', viewCap: 2, views: 2, isSpent: true }),
    ]);

    renderInAnAddress(<SharePanel />);

    expect(await screen.findByText('Revoked')).toBeInTheDocument();
    expect(screen.getByText('Expired')).toBeInTheDocument();
    expect(screen.getByText('Limit reached')).toBeInTheDocument();
  });

  it('says how far through its allowance a link is', async () => {
    fetchShares.mockResolvedValue([share({ viewCap: 5, views: 2 })]);

    renderInAnAddress(<SharePanel />);

    expect(await screen.findByText(/Opened 2 of 5 times/)).toBeInTheDocument();
  });

  it('counts the openings of a link with no limit without inventing one', async () => {
    fetchShares.mockResolvedValue([share({ views: 3 })]);

    renderInAnAddress(<SharePanel />);

    expect(await screen.findByText(/Opened 3 times/)).toBeInTheDocument();
  });

  it('says a link opened once was opened one time rather than one times', async () => {
    fetchShares.mockResolvedValue([share({ views: 1 })]);

    renderInAnAddress(<SharePanel />);

    expect(await screen.findByText(/Opened 1 time/)).toBeInTheDocument();
  });

  it('says first that withdrawing takes anybody watching with it, then withdraws', async () => {
    fetchShares.mockResolvedValue([share()]);

    const user = userEvent.setup();

    renderInAnAddress(<SharePanel />);

    await user.click(
      await screen.findByRole('button', { name: 'Revoke the share link for The Thing' }),
    );

    expect(
      await screen.findByText(/including for anyone watching through it now/),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Revoke link' }));

    await waitFor(() => {
      expect(revokeShare).toHaveBeenCalledWith('share-1');
    });
  });

  it('reads the links again once one has been withdrawn', async () => {
    fetchShares.mockResolvedValue([share()]);

    const user = userEvent.setup();

    renderInAnAddress(<SharePanel />);

    await withdraw(user, 'The Thing');

    await waitFor(() => {
      expect(fetchShares).toHaveBeenCalledTimes(2);
    });
  });

  it('can withdraw a used-up link, since whoever opened it can still watch', async () => {
    fetchShares.mockResolvedValue([share({ viewCap: 1, views: 1, isSpent: true })]);

    const user = userEvent.setup();

    renderInAnAddress(<SharePanel />);

    expect(await screen.findByText('Anyone who opened it can still watch')).toBeInTheDocument();

    await withdraw(user, 'The Thing');

    await waitFor(() => {
      expect(revokeShare).toHaveBeenCalledWith('share-1');
    });
  });

  it('leaves a link alone where the confirmation is dismissed', async () => {
    fetchShares.mockResolvedValue([share()]);

    const user = userEvent.setup();

    renderInAnAddress(<SharePanel />);

    await user.click(
      await screen.findByRole('button', { name: 'Revoke the share link for The Thing' }),
    );
    await user.keyboard('{Escape}');

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Revoke link' })).not.toBeInTheDocument();
    });

    expect(revokeShare).not.toHaveBeenCalled();
  });

  it('offers no way to withdraw a link that has already ended', async () => {
    fetchShares.mockResolvedValue([share({ isRevoked: true, isSpent: true })]);

    renderInAnAddress(<SharePanel />);

    expect(await screen.findByText('Revoked')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Revoke the share link for The Thing' }),
    ).not.toBeInTheDocument();
  });

  it('says plainly when nothing has been handed out', async () => {
    renderInAnAddress(<SharePanel />);

    expect(await screen.findByText(/You haven’t created any share links/)).toBeInTheDocument();
  });

  it('says the links could not be read, rather than that there are none', async () => {
    fetchShares.mockRejectedValue(new Error('offline'));

    renderInAnAddress(<SharePanel />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t load');
    expect(screen.queryByText(/You haven’t created any share links/)).not.toBeInTheDocument();
  });

  it('offers to read them again', async () => {
    fetchShares.mockRejectedValue(new Error('offline'));

    renderInAnAddress(<SharePanel />);

    expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});
