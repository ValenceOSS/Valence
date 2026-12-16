import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { aCatalogueEntry } from '@ValenceClient/testing/aCatalogueEntry';
import { aMediaRequest } from '@ValenceClient/testing/aMediaRequest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { CataloguePanel } from './CataloguePanel';
import type { CatalogueEntry } from '@ValenceContracts/schemas/AdminCatalogue';
import type { MediaRequest } from '@ValenceContracts/schemas/MediaRequest';
import type * as Requests from '@ValenceClient/requests/fetchMediaRequests';
import type * as FetchRequests from '@ValenceClient/requests/fetchRequests';

const catalogue = vi.hoisted((): { entries: CatalogueEntry[]; reads: number } => ({
  entries: [],
  reads: 0,
}));
const failing = vi.hoisted(() => ({ count: 0 }));
const requested = vi.hoisted((): { requests: MediaRequest[] } => ({ requests: [] }));
const held = vi.hoisted((): { kinds: string[] } => ({ kinds: ['movies', 'shows'] }));
const decideMediaRequests = vi.fn<typeof Requests.decideMediaRequests>();
const searchMissing = vi.fn<typeof Requests.searchMissing>();

vi.mock('@ValenceClient/requests/fetchTitleCatalogue', () => ({
  fetchTitleCatalogue: () => {
    catalogue.reads += 1;

    return Promise.resolve(catalogue.entries);
  },
  fetchTitleFiles: () => Promise.resolve({ folder: null, files: [] }),
}));

vi.mock('@ValenceClient/requests/fetchRequests', async (importOriginal) => ({
  ...(await importOriginal<typeof FetchRequests>()),
  fetchRequestsOverview: () =>
    Promise.resolve({
      address: 'http://requests:8421',
      isReachable: true,
      problem: null,
      problemCode: null,
      checkedAt: '2026-11-03T00:00:00.000Z',
      status: null,
      work: {
        awaitingApproval: 0,
        searching: 0,
        downloading: 0,
        failed: failing.count,
        arrivedToday: 0,
        downloadBytesPerSecond: 0,
        clients: { total: 0, reachable: 0, failing: [] },
      },
    }),
}));

vi.mock('@ValenceClient/library/fetchLibrary', () => ({
  fetchLibraries: () =>
    Promise.resolve(
      held.kinds.map((kind, at) => ({ id: at.toString(), kind, name: `${kind} ${at.toString()}` })),
    ),
}));

vi.mock('@ValenceClient/requests/fetchMediaRequests', () => ({
  fetchMediaRequests: () => Promise.resolve(requested.requests),
  decideMediaRequests: (...given: Parameters<typeof Requests.decideMediaRequests>) =>
    decideMediaRequests(...given),
  searchMissing: () => searchMissing(),
}));

const ASKED = aMediaRequest({ id: '6ba7b810-9dad-11d1-80b4-00c04fd43001', approval: 'awaiting' });

beforeEach(() => {
  held.kinds = ['movies', 'shows'];
  catalogue.reads = 0;
  failing.count = 0;
  requested.requests = [ASKED];
  catalogue.entries = [
    aCatalogueEntry({ key: 'film:1', title: 'Held Film', addedAt: '2026-01-01T00:00:00.000Z' }),
    aCatalogueEntry({
      key: 'film:2',
      title: 'Asked Film',
      status: 'toApprove',
      requestId: ASKED.id,
      addedAt: '2026-02-01T00:00:00.000Z',
    }),
    aCatalogueEntry({ key: 'series:3', tab: 'shows', kind: 'series', title: 'A Show' }),
  ];
  decideMediaRequests.mockReset().mockResolvedValue({
    value: { decided: [ASKED], refused: [] },
    refusal: null,
  });
  searchMissing.mockReset().mockResolvedValue({
    value: { searched: 2, startedAt: '2026-01-01T00:00:00.000Z' },
    refusal: null,
  });
});

/**
 * The Catalogue on its Films tab, with nothing open.
 */
const aPanel = (overrides: Partial<Parameters<typeof CataloguePanel>[0]> = {}) => {
  const props = {
    tab: 'films' as const,
    title: null,
    onTab: vi.fn(),
    onOpen: vi.fn(),
    ...overrides,
  };

  renderInAnAddress(<CataloguePanel {...props} />);

  return props;
};

describe('CataloguePanel', () => {
  it('shows a tab’s titles with the statuses they stand at, and opens one', async () => {
    const { onOpen } = aPanel();

    expect(await screen.findByRole('button', { name: /Held Film/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /A Show/ })).not.toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Everything\s*2/ })).toBeChecked();
    expect(screen.getByRole('radio', { name: /To approve\s*1/ })).toBeInTheDocument();

    await userEvent.setup({ delay: null }).click(screen.getByRole('button', { name: /Held Film/ }));

    expect(onOpen).toHaveBeenCalledWith('film:1');
  });

  it('narrows to a status from its tile', async () => {
    const user = userEvent.setup({ delay: null });

    aPanel();

    await user.click(await screen.findByRole('radio', { name: /To approve/ }));

    expect(screen.queryByRole('button', { name: /Held Film/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Asked Film/ })).toBeInTheDocument();
  });

  it('switches to another kind of library', async () => {
    const user = userEvent.setup({ delay: null });
    const { onTab } = aPanel();

    await user.click(await screen.findByRole('button', { name: 'Kind of library' }));
    await user.click(await screen.findByRole('menuitemradio', { name: 'Shows' }));

    expect(onTab).toHaveBeenCalledWith('shows');
  });

  it('says which kind of library holds failed requests, counted as the badge counts them', async () => {
    const user = userEvent.setup({ delay: null });

    const lost = aMediaRequest({ id: '6ba7b810-9dad-11d1-80b4-00c04fd43004', state: 'failed' });
    const gone = aMediaRequest({ id: '6ba7b810-9dad-11d1-80b4-00c04fd43005', state: 'failed' });
    const partly = aMediaRequest({
      id: '6ba7b810-9dad-11d1-80b4-00c04fd43006',
      state: 'downloading',
    });

    requested.requests = [ASKED, lost, gone, partly];
    catalogue.entries = [
      ...catalogue.entries,
      aCatalogueEntry({
        key: 'series:4',
        tab: 'shows',
        kind: 'series',
        title: 'Lost',
        status: 'failed',
        requestId: lost.id,
      }),
      aCatalogueEntry({
        key: 'series:5',
        tab: 'shows',
        kind: 'series',
        title: 'Gone',
        status: 'failed',
        requestId: gone.id,
      }),
      aCatalogueEntry({
        key: 'series:6',
        tab: 'shows',
        kind: 'series',
        title: 'Partly',
        status: 'failed',
        requestId: partly.id,
      }),
    ];

    aPanel();

    await user.click(await screen.findByRole('button', { name: 'Kind of library' }));

    expect(
      await screen.findByRole('menuitemradio', { name: 'Shows (2 failed)' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('menuitemradio', { name: 'Films' })).toBeInTheDocument();
  });

  it('reads the titles again once the server reports a new failure, so the counts keep up', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    try {
      aPanel();

      expect(await screen.findByText('Held Film')).toBeInTheDocument();
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1000);
      });

      const before = catalogue.reads;

      failing.count = 1;
      await act(async () => {
        await vi.advanceTimersByTimeAsync(31_000);
      });

      await waitFor(() => {
        expect(catalogue.reads).toBeGreaterThan(before);
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it('approves several titles waiting on approval at once', async () => {
    const user = userEvent.setup({ delay: null });

    aPanel();

    await user.click(await screen.findByRole('button', { name: 'Select several' }));
    await user.click(screen.getByRole('checkbox', { name: /Asked Film/ }));
    await user.click(screen.getByRole('button', { name: 'Approve' }));

    await waitFor(() => {
      expect(decideMediaRequests).toHaveBeenCalledWith([ASKED.id], 'approve', '');
    });
  });

  it('leaves out of a decision a chosen title the search has since hidden', async () => {
    const user = userEvent.setup({ delay: null });

    aPanel();

    await user.click(await screen.findByRole('button', { name: 'Select several' }));
    await user.click(screen.getByRole('checkbox', { name: /Asked Film/ }));
    await user.type(screen.getByRole('searchbox', { name: 'Find a title' }), 'held');

    expect(screen.getByRole('button', { name: 'Approve' })).toBeDisabled();
  });

  it('searches for everything missing', async () => {
    aPanel();

    const user = userEvent.setup({ delay: null });

    await user.click(await screen.findByRole('button', { name: 'Search all missing' }));
    await user.click(await screen.findByRole('button', { name: 'Search' }));

    await waitFor(() => {
      expect(searchMissing).toHaveBeenCalled();
    });
  });

  it('finds titles by name', async () => {
    const user = userEvent.setup({ delay: null });

    aPanel();

    await user.type(await screen.findByRole('searchbox', { name: 'Find a title' }), 'asked');

    expect(screen.queryByRole('button', { name: /Held Film/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Asked Film/ })).toBeInTheDocument();
  });

  it('narrows a tab to one library where the server has several of its kind', async () => {
    const user = userEvent.setup({ delay: null });

    held.kinds = ['movies', 'movies', 'shows'];
    catalogue.entries = [
      aCatalogueEntry({ key: 'film:1', title: 'Held Film', libraryId: '0' }),
      aCatalogueEntry({ key: 'film:2', title: 'Other Film', libraryId: '1' }),
    ];

    aPanel();

    await user.click(await screen.findByRole('button', { name: 'Which library' }));
    await user.click(await screen.findByRole('menuitemradio', { name: 'movies 1' }));

    expect(screen.queryByRole('button', { name: /Held Film/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Other Film/ })).toBeInTheDocument();
  });

  it('has no library menu where the server has one library of the kind', async () => {
    aPanel();

    expect(await screen.findByRole('button', { name: /Held Film/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Which library' })).not.toBeInTheDocument();
  });

  it('offers no kind of library the server lacks', async () => {
    const user = userEvent.setup({ delay: null });

    aPanel();

    await user.click(await screen.findByRole('button', { name: 'Kind of library' }));

    expect(await screen.findByRole('menuitemradio', { name: 'Shows' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitemradio', { name: 'Music' })).not.toBeInTheDocument();
    expect(screen.queryByRole('menuitemradio', { name: 'Books' })).not.toBeInTheDocument();
  });

  it('has no kind menu where the server has one kind of library', async () => {
    held.kinds = ['shows'];

    aPanel({ tab: 'shows' });

    expect(await screen.findByRole('button', { name: /A Show/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Kind of library' })).not.toBeInTheDocument();
  });

  it('opens on the first tab there is where the one asked for has no library', async () => {
    held.kinds = ['shows'];

    aPanel({ tab: 'films' });

    expect(await screen.findByRole('button', { name: /A Show/ })).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(CataloguePanel.displayName).toBe('CataloguePanel');
  });
});
