import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ShareRow } from './ShareRow';
import type { Share } from '@ValenceContracts/schemas/Share';

const NOW = Date.parse('2026-08-14T12:00:00.000Z');

const share = (overrides: Partial<Share> = {}): Share => ({
  id: 'share-1',
  kind: 'item',
  mediaId: 'media-1',
  seriesId: null,
  bookId: null,
  artworkMediaId: 'media-1',
  title: 'Severance',
  createdAt: '2026-08-10T09:00:00.000Z',
  expiresAt: null,
  viewCap: null,
  views: 2,
  isRevoked: false,
  episode: { seasonNumber: 1, episodeNumber: 3, title: 'Pilot' },
  isSpent: false,
  ...overrides,
});

describe('ShareRow', () => {
  it('names the episode under its programme, and says how often it was opened', () => {
    render(<ShareRow share={share()} now={NOW} onWithdraw={vi.fn()} />);

    expect(screen.getByText('Severance')).toBeInTheDocument();
    expect(screen.getByText('S1 E3 · Pilot')).toBeInTheDocument();
    expect(screen.getByText(/Opened 2 times/u)).toBeInTheDocument();
  });

  it('marks a live link and what will end it, and revokes it when asked', async () => {
    const onWithdraw = vi.fn();

    render(<ShareRow share={share()} now={NOW} onWithdraw={onWithdraw} />);

    expect(screen.getByText('Live')).toBeInTheDocument();
    expect(screen.getByText('Until revoked')).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: 'Revoke the share link for Severance' }),
    );

    expect(onWithdraw).toHaveBeenCalledWith(share());
  });

  it('offers nothing to press on a revoked link', () => {
    render(<ShareRow share={share({ isRevoked: true })} now={NOW} onWithdraw={vi.fn()} />);

    expect(screen.getByText('Revoked')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ShareRow.displayName).toBe('ShareRow');
  });
});
