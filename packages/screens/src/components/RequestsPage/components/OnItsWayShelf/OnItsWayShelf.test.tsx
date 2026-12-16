import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { aMediaRequest } from '@ValenceClient/testing/aMediaRequest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { OnItsWayShelf } from './OnItsWayShelf';
import type { MediaRequest } from '@ValenceContracts/schemas/MediaRequest';
import type * as Motion from 'motion/react';

const held: { requests: MediaRequest[] } = { requests: [] };

vi.mock('motion/react', async (original) => ({
  ...(await original<typeof Motion>()),
  useInView: () => true,
}));

vi.mock('@ValenceClient/requests/fetchMediaRequests', () => ({
  fetchMediaRequests: () => Promise.resolve(held.requests),
}));

vi.mock('@ValenceClient/requests/fetchAskable', () => ({
  fetchRequestProgress: () => Promise.resolve([]),
}));

vi.mock('@ValenceClient/session/auth', () => ({
  fetchSession: () =>
    Promise.resolve({ id: 'me', name: 'Ada', email: 'ada@valence.test', image: null }),
}));

describe('OnItsWayShelf', () => {
  it('shows what anybody asked for that has not come yet, and opens it', async () => {
    const onAsk = vi.fn();

    held.requests = [
      aMediaRequest({
        id: 'a',
        title: 'Coming Film',
        tmdbId: 7,
        state: 'wanted',
        requestedBy: { id: 'me', name: 'Ada' },
      }),
      aMediaRequest({
        id: 'b',
        title: 'Here Film',
        state: 'available',
        requestedBy: { id: 'me', name: 'Ada' },
      }),
      aMediaRequest({
        id: 'c',
        title: 'Their Film',
        state: 'wanted',
        requestedBy: { id: 'them', name: 'Sam' },
      }),
    ];

    renderInAnAddress(<OnItsWayShelf onAsk={onAsk} onOpenAll={vi.fn()} />);

    await userEvent.setup().click(await screen.findByRole('button', { name: /Coming Film/ }));

    expect(onAsk).toHaveBeenCalledWith('film:7');
    expect(screen.queryByRole('button', { name: /Here Film/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Their Film/ })).toBeInTheDocument();
  });

  it('names everybody who asked by their own names, never by the quality they asked at', async () => {
    held.requests = [
      aMediaRequest({
        id: 'a',
        title: 'Coming Film',
        tmdbId: 7,
        state: 'wanted',
        requestedBy: { id: 'me', name: 'Ada', profileName: '4K' },
        alsoAskedBy: [{ id: 'them', name: 'Sam', profileName: '1080p' }],
      }),
    ];

    renderInAnAddress(<OnItsWayShelf onAsk={vi.fn()} onOpenAll={vi.fn()} />);

    expect(await screen.findByText(/Requested by Ada and 1 other/)).toBeInTheDocument();
    expect(screen.queryByText(/4K/)).not.toBeInTheDocument();
  });

  it('shows a title only followed without saying anybody asked for it', async () => {
    held.requests = [
      aMediaRequest({
        id: 'a',
        title: 'Followed Show',
        tmdbId: 7,
        state: 'wanted',
        origin: 'monitored',
        requestedBy: { id: 'me', name: 'Ada' },
      }),
    ];

    renderInAnAddress(<OnItsWayShelf onAsk={vi.fn()} onOpenAll={vi.fn()} />);

    expect(await screen.findByRole('button', { name: /Followed Show/ })).toBeInTheDocument();
    expect(screen.queryByText(/Requested by/)).not.toBeInTheDocument();
  });

  it('draws nothing where nothing is on its way', async () => {
    held.requests = [];

    const answers = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    renderInAnAddress(
      <QueryClientProvider client={answers}>
        <OnItsWayShelf onAsk={vi.fn()} onOpenAll={vi.fn()} />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(answers.isFetching()).toBe(0);
    });

    expect(screen.queryByText('Requested')).not.toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(OnItsWayShelf.displayName).toBe('OnItsWayShelf');
  });
});
