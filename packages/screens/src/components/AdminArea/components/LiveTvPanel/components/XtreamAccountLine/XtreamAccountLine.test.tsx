import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { XtreamAccountLine } from '@ValenceScreens/components/AdminArea/components/LiveTvPanel/components/XtreamAccountLine/XtreamAccountLine';
import type { LiveSource } from '@ValenceContracts/schemas/LiveTv';

const readFromServer = vi.hoisted(() => vi.fn());

vi.mock('@ValenceClient/query/readFromServer', () => ({ readFromServer }));

const SOURCE: LiveSource = {
  id: '6b1f0000-0000-4000-8000-000000000001',
  name: 'Provider',
  kind: 'xtream',
  address: 'http://line.example.com',
  guideUrl: null,
  logoUrl: null,
  hasPicture: false,
  channelCount: 10,
  refreshedAt: null,
  problem: null,
  username: 'someone',
  categoryIds: null,
  account: { status: 'active', expiresAt: null, maxConnections: 2, activeConnections: null },
  userAgent: null,
  streamFormat: 'ts',
};

const drawn = (source: LiveSource = SOURCE) => {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <XtreamAccountLine source={source} />
    </QueryClientProvider>,
  );
};

describe('XtreamAccountLine', () => {
  beforeEach(() => {
    readFromServer.mockReset();
  });

  it('says how many streams are in use, as the provider says now', async () => {
    readFromServer.mockResolvedValue({ ...SOURCE.account, activeConnections: 1 });
    drawn();

    expect(await screen.findByText('Account active · 1 of 2 streams in use')).toBeInTheDocument();
  });

  it('shows the account as last read while the provider cannot be asked', async () => {
    readFromServer.mockRejectedValue(new Error('unreachable'));
    drawn();

    expect(await screen.findByText('Account active · 2 streams at once')).toBeInTheDocument();
  });

  it('says an account that is not active in red', async () => {
    readFromServer.mockRejectedValue(new Error('unreachable'));
    drawn({
      ...SOURCE,
      account: { status: 'expired', expiresAt: null, maxConnections: 2, activeConnections: null },
    });

    expect(await screen.findByText(/Account expired/)).toHaveClass('text-danger');
  });
});
