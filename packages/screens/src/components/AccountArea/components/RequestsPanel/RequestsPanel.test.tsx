import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { aMediaRequest } from '@ValenceClient/testing/aMediaRequest';
import { renderInAShell } from '@ValenceScreens/testing/renderInAShell';
import type * as Requests from '@ValenceClient/requests/fetchMediaRequests';
import { RequestsPanel } from './RequestsPanel';

const { fetchMediaRequestsMock } = vi.hoisted(() => ({ fetchMediaRequestsMock: vi.fn() }));

vi.mock('@ValenceClient/requests/fetchMediaRequests', async (importOriginal) => ({
  ...(await importOriginal<typeof Requests>()),
  fetchMediaRequests: fetchMediaRequestsMock,
}));

vi.mock('@ValenceClient/requests/useMe', () => ({
  useMe: () => ({ accountId: 'someone', profileId: null }),
}));

describe('RequestsPanel', () => {
  beforeEach(() => {
    fetchMediaRequestsMock.mockResolvedValue([
      aMediaRequest({ id: 'a1', title: 'Coming soon', state: 'wanted' }),
      aMediaRequest({ id: 'a2', title: 'Arrived', state: 'available', mediaId: 'arrived' }),
      aMediaRequest({
        id: 'a3',
        title: 'Not mine',
        requestedBy: { id: 'somebody-else', name: 'Kim' },
      }),
    ]);
  });

  it('lists only this profile’s requests, what is coming apart from what has arrived', async () => {
    renderInAShell(<RequestsPanel />);

    const coming = await screen.findByRole('region', { name: 'In progress' });
    const here = screen.getByRole('region', { name: 'In your library' });

    expect(within(coming).getByText('Coming soon (2021)')).toBeInTheDocument();
    expect(within(here).getByText('Arrived (2021)')).toBeInTheDocument();
    expect(screen.queryByText(/Not mine/u)).not.toBeInTheDocument();
  });

  it('says so when this profile has asked for nothing', async () => {
    fetchMediaRequestsMock.mockResolvedValue([]);

    renderInAShell(<RequestsPanel />);

    expect(await screen.findByText('You haven’t requested anything yet.')).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(RequestsPanel.displayName).toBe('RequestsPanel');
  });
});
