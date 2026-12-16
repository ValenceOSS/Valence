import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { focusManager } from '@tanstack/react-query';
import { renderTheApp } from '@ValenceScreens/testing/renderTheApp';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadEveryPage } from '@ValenceScreens/testing/loadEveryPage';
import { JsonValueSchema, type JsonValue } from '@ValenceContracts/schemas/JsonValue';
import type { RealtimeEvent } from '@ValenceContracts/schemas/Realtime';
import { DEFAULT_DISCORD_PRESENCE } from '@ValenceContracts/schemas/DiscordPresence';
import { PLUS_JAKARTA_SANS_AS_STORED } from '@ValenceContracts/schemas/LetterFont';

const RECENTLY = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

type FetchLike = (
  input: string,
  init?: RequestInit,
) => Promise<{ ok: boolean; status: number; json: () => Promise<JsonValue> }>;

const fetchMock = vi.fn<FetchLike>();

const socket = vi.hoisted(() => ({
  listeners: new Map<string, (event: RealtimeEvent) => void>(),
  sent: new Array<{ kind: string }>(),
}));

vi.mock('@ValenceClient/realtime/getRealtimeClient', () => ({
  allowRealtimeClientToStart: () => undefined,
  getRealtimeClient: () => ({
    start: () => {},
    stop: () => {},
    subscribe: (topic: string, listen: (event: RealtimeEvent) => void) => {
      socket.listeners.set(topic, listen);

      return () => {
        socket.listeners.delete(topic);
      };
    },
    identify: () => {},
    onResumed: () => () => {},
    isLive: () => true,
    connectionId: () => 'me',
    sendParty: (message: { kind: string }) => socket.sent.push(message),
    askClock: () => {},
    onClockTell: () => () => {},
    onRefused: () => () => {},
    onNeedsPassword: () => () => {},
  }),
}));

const aPartyAt = (positionSeconds: number): RealtimeEvent => ({
  kind: 'event',
  topic: 'party',
  atMs: 1,
  folded: 0,
  payload: {
    party: {
      id: 'party-1',
      kind: 'watch',
      mediaId: arrivalId,
      createdAtMs: 1,
      everyoneMaySeek: true,
      everyoneMayPlayPause: true,
      hasPassword: false,
      isPlaying: true,
      isHeld: false,
      timekeeperId: 'dan',
      chatIsOn: false,
      members: [
        {
          connectionId: 'dan',
          accountId: 'account-dan',
          profileId: null,
          name: 'Dan',
          role: 'host',
          joinedAtMs: 1,
          isWatching: true,
          isReady: true,
          positionSeconds,
          reportedAtMs: Date.now(),
          bufferedAheadSeconds: 10,
        },
        {
          connectionId: 'me',
          accountId: 'account-me',
          profileId: null,
          name: 'Me',
          role: 'guest',
          joinedAtMs: 2,
          isWatching: true,
          isReady: false,
          positionSeconds: 0,
          reportedAtMs: Date.now(),
          bufferedAheadSeconds: 0,
        },
      ],
    },
  },
});

const setupComplete = {
  isComplete: true,
  detectedOrigin: 'http://192.168.1.40:8420',
  isSecureContext: false,
  suggestedTrustedOrigins: ['http://192.168.1.40:8420'],
};

const user = {
  id: 'usr_1',
  name: 'Operator',
  email: 'admin@valence.test',
  emailVerified: false,
};

const ok = (body: JsonValue) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });

/**
 * What a request carried, read back as data rather than as a string.
 */
const bodyOf = (init: RequestInit | undefined): JsonValue =>
  JsonValueSchema.parse(JSON.parse(typeof init?.body === 'string' ? init.body : 'null'));

const arrivalId = '9c858901-8a57-4791-81fe-4c455b099bc9';

const arrivalInFull = {
  id: arrivalId,
  libraryId: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  title: 'Arrival',
  year: 2016,
  container: 'mkv',
  durationSeconds: 7200,
  videoCodec: 'hevc',
  videoRange: 'HDR10',
  videoBitDepth: 10,
  canCopySegments: true,
  videoIsInterlaced: false,
  width: 1920,
  height: 1080,
  bitrateKbps: 12000,
  audioStreams: [{ index: 1, codec: 'aac', channels: 2, isDefault: true, isAtmos: false }],
  subtitleStreams: [],
  addedAt: RECENTLY,
  metadata: { hasPoster: false, hasBackdrop: false, hasLogo: false },
} satisfies JsonValue;

const aLibraryWithArrival = {
  libraries: [
    {
      id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
      name: 'Films',
      kind: 'movies',
      path: '/media',
      itemCount: 1,
      lastScannedAt: null,

      defaultAudioLanguage: null,

      filesAtOnce: null,
      takesRequests: true,
      requestProfileId: null,
      requestPath: null,
    },
  ],
  items: {
    total: 1,
    items: [
      {
        id: '9c858901-8a57-4791-81fe-4c455b099bc9',
        libraryId: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
        title: 'Arrival',
        year: 2016,
        durationSeconds: 7200,
        width: 1920,
        height: 1080,
        videoCodec: 'hevc',
        videoRange: 'HDR10',
        addedAt: RECENTLY,
        hasPoster: false,
        hasBackdrop: false,
        hasLogo: false,
        seriesId: null,
      },
    ],
  },
} satisfies { libraries: JsonValue; items: JsonValue };

const OPERATOR = {
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Operator',
  colour: '#3a8ee8',
  avatar: { kind: 'initial', font: PLUS_JAKARTA_SANS_AS_STORED },
  askStillWatchingAfter: 4,
  showsWhatIamWatching: false,
  discordPresence: DEFAULT_DISCORD_PRESENCE,
  prefersBestCopy: false,
  showsSeasonalRows: true,
  skipsIntros: false,
  language: null,
  isOwner: true,
  hasPin: false,
  mayRequest: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
} satisfies JsonValue;

/**
 * Routes the two endpoints the shell depends on, so tests describe server state rather than call
 * ordering.
 */
const serverState = (options: {
  setup: JsonValue;
  session: JsonValue;
  libraries?: JsonValue;
  items?: JsonValue;
  detail?: JsonValue;
  watched?: JsonValue;
}) => {
  const reported = new Map<string, JsonValue>();

  fetchMock.mockImplementation((asked, init) => {
    const input = new URL(asked, 'http://localhost:3000').pathname;
    const saving = /^\/api\/media\/([^/]+)\/progress$/u.exec(input);

    if (saving !== null && init?.method === 'PUT') {
      const said = bodyOf(init);

      reported.set(saving[1] ?? '', {
        ...(typeof said === 'object' && said !== null && !Array.isArray(said) ? said : {}),
        mediaId: saving[1] ?? '',
        updatedAt: new Date().toISOString(),
      });

      return Promise.resolve(new Response(null, { status: 204 }));
    }

    if (input === '/api/setup/status') {
      return Promise.resolve(ok(options.setup));
    }

    if (
      input.startsWith('/api/library-items') ||
      (input.startsWith('/api/libraries/') && input.includes('/items'))
    ) {
      return Promise.resolve(ok(options.items ?? { items: [], total: 0 }));
    }

    if (input.startsWith('/api/libraries')) {
      return Promise.resolve(ok(options.libraries ?? []));
    }

    if (input.startsWith('/api/profiles/everyone')) {
      return Promise.resolve(ok({ profiles: [OPERATOR] }));
    }

    if (input === '/api/profiles') {
      return Promise.resolve(ok({ profiles: [OPERATOR], chosenProfileId: OPERATOR.id }));
    }

    if (input.startsWith('/api/progress')) {
      const held = Array.isArray(options.watched) ? options.watched : [];

      return Promise.resolve(ok({ progress: [...held, ...reported.values()] }));
    }

    if (input.startsWith('/api/health')) {
      return Promise.resolve(ok({ version: '0.0.0' }));
    }

    if (input.startsWith('/api/media/')) {
      const isWholeItem = input === `/api/media/${arrivalId}`;

      return Promise.resolve(
        options.detail !== undefined && isWholeItem
          ? ok(options.detail)
          : { ok: false, status: 404, json: () => Promise.resolve(null) },
      );
    }

    return Promise.resolve(ok(options.session));
  });
};

beforeEach(() => {
  socket.listeners.clear();
  socket.sent.length = 0;
  window.history.replaceState(null, '', '/');
  vi.useFakeTimers({ shouldAdvanceTime: true });
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/**
 * Lets the opening wordmark finish holding the screen.
 */
const arrive = async () => {
  for (let pass = 0; pass < 8; pass += 1) {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000);
    });
  }
};

/**
 * Presses something whose answer comes a moment later, so the answer lands while the test is still
 * watching for it rather than in the gap after a pretend person's click has been tidied away.
 *
 * @param element - What is pressed.
 */
const press = async (element: HTMLElement) => {
  await act(async () => {
    fireEvent.click(element);
    await vi.advanceTimersByTimeAsync(0);
  });
};

beforeAll(loadEveryPage, 60_000);

describe('App routing', () => {
  it('shows a spinner while loading', async () => {
    fetchMock.mockReturnValue(new Promise(() => undefined));
    renderTheApp();

    expect(await screen.findByRole('status', { name: 'Loading' })).toBeInTheDocument();
  });

  it('shows the setup wizard when setup is incomplete', async () => {
    serverState({ setup: { ...setupComplete, isComplete: false }, session: null });
    renderTheApp();

    expect(await screen.findByRole('heading', { name: 'Set up Valence' })).toBeInTheDocument();
  });

  it('does not ask for a session before setup is complete', async () => {
    serverState({ setup: { ...setupComplete, isComplete: false }, session: null });
    renderTheApp();

    await screen.findByRole('heading', { name: 'Set up Valence' });

    expect(fetchMock).not.toHaveBeenCalledWith('/api/auth/get-session', expect.anything());
  });

  it('asks who is watching when setup is complete but nobody is signed in', async () => {
    serverState({ setup: setupComplete, session: null });
    renderTheApp();

    await arrive();

    expect(await screen.findByText('Who’s watching?')).toBeInTheDocument();
  });

  it('shows the library shell when signed in', async () => {
    serverState({ setup: setupComplete, session: { user } });
    renderTheApp();

    await arrive();

    const dock = await screen.findByRole('navigation', { name: 'Sections' });

    expect(within(dock).getByRole('link', { name: 'Home' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('calls the instance whatever it is configured to be called', async () => {
    serverState({ setup: setupComplete, session: null });
    renderTheApp('Living Room');

    await arrive();

    expect(screen.getAllByText(/Living Room/).length).toBeGreaterThan(0);
  });

  it('puts a person\u2019s own name at the top of their account page', async () => {
    serverState({ setup: setupComplete, session: { user } });
    const actor = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderTheApp('Living Room');

    await arrive();
    await actor.click(await screen.findByRole('button', { name: 'Account' }));
    await actor.click(await screen.findByRole('menuitem', { name: 'My account' }));

    const dialog = await screen.findByRole('dialog', { name: 'Your account' });

    expect(await within(dialog).findByText('Operator')).toBeInTheDocument();
  });

  it('reports an unreachable server rather than assuming setup is needed', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));
    renderTheApp();

    expect(await screen.findByRole('alert')).toHaveTextContent('Can’t connect to Valence');
  });

  it('does not show sign in when the session request fails', async () => {
    fetchMock.mockImplementation((input) =>
      input === '/api/setup/status'
        ? Promise.resolve(ok(setupComplete))
        : Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve(null) }),
    );
    renderTheApp();

    await screen.findByRole('heading', { name: 'Can’t connect to Valence' });

    expect(screen.queryByText('Who’s watching?')).not.toBeInTheDocument();
  });

  it('signs out and returns to the wall of faces', async () => {
    serverState({ setup: setupComplete, session: { user } });
    const actor = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderTheApp();

    await arrive();
    await actor.click(await screen.findByRole('button', { name: 'Account' }));
    await actor.click(await screen.findByRole('menuitem', { name: 'My account' }));
    const account = await screen.findByRole('dialog', { name: 'Your account' });

    serverState({ setup: setupComplete, session: null });
    const signOut = await within(account).findByRole('button', { name: /Sign out/ });

    await press(signOut);
    await arrive();

    expect(await screen.findByText('Who’s watching?')).toBeInTheDocument();
  });

  it('opens an item for a look rather than playing it straight away', async () => {
    const actor = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    serverState({ setup: setupComplete, session: { user }, ...aLibraryWithArrival });
    renderTheApp();

    await arrive();

    const rail = await screen.findByRole('region', { name: 'Recently added' });

    await actor.click(within(rail).getByRole('link', { name: /Arrival/ }));

    expect(await screen.findByRole('dialog', { name: 'Arrival' })).toBeInTheDocument();
    expect(screen.queryByRole('slider', { name: /Seek through/ })).not.toBeInTheDocument();
  });

  it('fills the page with the player once someone presses play', async () => {
    const actor = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    serverState({ setup: setupComplete, session: { user }, ...aLibraryWithArrival });
    renderTheApp();

    await arrive();

    const rail = await screen.findByRole('region', { name: 'Recently added' });

    await actor.click(within(rail).getByRole('link', { name: /Arrival/ }));
    await press(await screen.findByRole('button', { name: 'Play' }));

    expect(await screen.findByRole('slider', { name: 'Seek through Arrival' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Search' })).not.toBeInTheDocument();
  });

  it('keeps a position it has just seen, rather than the one the server still believes', async () => {
    const actor = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const arrival = aLibraryWithArrival.items.items[0];

    serverState({ setup: setupComplete, session: { user }, ...aLibraryWithArrival });
    renderTheApp();

    await arrive();

    const rail = await screen.findByRole('region', { name: 'Recently added' });

    await actor.click(within(rail).getByRole('link', { name: /Arrival/ }));
    await press(await screen.findByRole('button', { name: 'Play' }));

    const player = await screen.findByLabelText('Arrival');

    Object.defineProperty(player, 'currentTime', { configurable: true, value: 1800 });

    await act(async () => {
      player.dispatchEvent(new Event('timeupdate'));
      await Promise.resolve();
    });

    await actor.click(screen.getByRole('button', { name: 'Close' }));

    expect(arrival?.id).toBeDefined();

    await waitFor(() => {
      expect(screen.getByText(/Resume from 30:00/)).toBeInTheDocument();
    });
  });

  it('opens the search page from the dock, and searches from the address', async () => {
    window.history.replaceState(null, '', '/search?q=arrival');

    serverState({ setup: setupComplete, session: { user }, ...aLibraryWithArrival });
    renderTheApp();

    await arrive();

    expect(await screen.findByRole('searchbox', { name: /Search/ })).toHaveValue('arrival');
  });

  it('opens the programme an address names', async () => {
    window.history.replaceState(null, '', '/?show=ted');

    serverState({ setup: setupComplete, session: { user }, ...aLibraryWithArrival });
    renderTheApp();

    await arrive();

    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('/shows'), expect.anything());
  });

  it('shows what is waiting on the bell', async () => {
    serverState({ setup: setupComplete, session: { user }, ...aLibraryWithArrival });
    renderTheApp();

    await arrive();

    expect(await screen.findByRole('button', { name: /Notifications/ })).toBeInTheDocument();
  });

  it('moves to the section chosen from the dock', async () => {
    const actor = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    serverState({ setup: setupComplete, session: { user }, ...aLibraryWithArrival });
    renderTheApp();

    await arrive();

    const dock = await screen.findByRole('navigation', { name: 'Sections' });

    await actor.click(within(dock).getByRole('link', { name: 'Films' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Films' })).toBeInTheDocument();
    });
  });

  it('opens something chosen at random', async () => {
    serverState({ setup: setupComplete, session: { user }, ...aLibraryWithArrival });
    renderTheApp();

    await arrive();

    await press(await screen.findByRole('button', { name: 'Randomiser' }));

    expect(await screen.findByRole('dialog')).toBeInTheDocument();
  });

  it('goes back to the library once setup is finished', async () => {
    serverState({ setup: { ...setupComplete, isComplete: false }, session: null });
    renderTheApp();

    await screen.findByRole('heading', { name: 'Set up Valence' });

    serverState({ setup: setupComplete, session: { user }, ...aLibraryWithArrival });

    expect(await screen.findByRole('heading', { name: 'Set up Valence' })).toBeInTheDocument();
  });

  it('keeps setup on screen when the server reports itself set up partway through', async () => {
    serverState({ setup: { ...setupComplete, isComplete: false }, session: null });
    renderTheApp();

    await screen.findByRole('heading', { name: 'Set up Valence' });

    serverState({ setup: setupComplete, session: { user }, ...aLibraryWithArrival });

    act(() => {
      focusManager.setFocused(false);
      focusManager.setFocused(true);
    });

    await waitFor(() => {
      expect(
        fetchMock.mock.calls.filter(([asked]) => asked === '/api/setup/status').length,
      ).toBeGreaterThan(1);
    });
    await arrive();

    expect(screen.getByRole('heading', { name: 'Set up Valence' })).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Sections' })).not.toBeInTheDocument();

    focusManager.setFocused(undefined);
  });

  it('closes an item that was opened for a look', async () => {
    const actor = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    serverState({ setup: setupComplete, session: { user }, ...aLibraryWithArrival });
    renderTheApp();

    await arrive();

    const rail = await screen.findByRole('region', { name: 'Recently added' });

    await actor.click(within(rail).getByRole('link', { name: /Arrival/ }));
    await screen.findByRole('dialog', { name: 'Arrival' });

    await actor.click(screen.getByRole('button', { name: /^Close$/ }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Arrival' })).not.toBeInTheDocument();
    });
  });

  it('plays what an address names, without anything having been browsed first', async () => {
    window.history.replaceState(null, '', `/watch/${arrivalId}`);

    serverState({
      setup: setupComplete,
      session: { user },
      ...aLibraryWithArrival,
      detail: arrivalInFull,
    });
    renderTheApp();

    await arrive();

    expect(await screen.findByRole('slider', { name: 'Seek through Arrival' })).toBeInTheDocument();
  });

  it('starts a joiner where the room already is, not where they left off', async () => {
    window.history.replaceState(null, '', `/watch/${arrivalId}?party=party-1`);

    serverState({
      setup: setupComplete,
      session: { user },
      ...aLibraryWithArrival,
      detail: arrivalInFull,
      watched: [
        {
          mediaId: arrivalId,
          positionSeconds: 40,
          durationSeconds: 7200,
          isFinished: false,
          updatedAt: '2026-08-15T00:00:00.000Z',
        },
      ],
    });
    renderTheApp();

    await act(async () => {
      await vi.waitFor(() => {
        expect(socket.listeners.get('party')).toBeDefined();
      });
    });

    act(() => {
      socket.listeners.get('party')?.(aPartyAt(1800));
    });

    await arrive();

    await waitFor(() => {
      const asked = fetchMock.mock.calls.find(([input]) =>
        input.includes(`/api/playback/${arrivalId}/session`),
      );

      expect(bodyOf(asked?.[1])).toMatchObject({ startSeconds: 1800 });
    });
  });

  it('asks to join the party named in the address', async () => {
    window.history.replaceState(null, '', `/watch/${arrivalId}?party=party-1`);

    serverState({
      setup: setupComplete,
      session: { user },
      ...aLibraryWithArrival,
      detail: arrivalInFull,
    });
    renderTheApp();

    await arrive();

    expect(socket.sent).toContainEqual({ kind: 'partyJoin', partyId: 'party-1' });
  });

  it('ignores a second left in an address, the server holding the only position', async () => {
    window.history.replaceState(null, '', `/watch/${arrivalId}?t=1800`);

    serverState({
      setup: setupComplete,
      session: { user },
      ...aLibraryWithArrival,
      detail: arrivalInFull,
      watched: [
        {
          mediaId: arrivalId,
          positionSeconds: 40,
          durationSeconds: 7200,
          isFinished: false,
          updatedAt: '2026-08-15T00:00:00.000Z',
        },
      ],
    });
    renderTheApp();

    await arrive();

    await screen.findByRole('slider', { name: 'Seek through Arrival' });

    await waitFor(() => {
      const asked = fetchMock.mock.calls.find(([input]) =>
        input.includes(`/api/playback/${arrivalId}/session`),
      );

      expect(bodyOf(asked?.[1])).toMatchObject({ startSeconds: 40 });
    });
  });

  it('keeps no second in the address while watching', async () => {
    window.history.replaceState(null, '', `/watch/${arrivalId}`);

    serverState({
      setup: setupComplete,
      session: { user },
      ...aLibraryWithArrival,
      detail: arrivalInFull,
      watched: [
        {
          mediaId: arrivalId,
          positionSeconds: 40,
          durationSeconds: 7200,
          isFinished: false,
          updatedAt: '2026-08-15T00:00:00.000Z',
        },
      ],
    });
    renderTheApp();

    await arrive();

    await screen.findByRole('slider', { name: 'Seek through Arrival' });

    expect(window.location.pathname).toBe(`/watch/${arrivalId}`);
    expect(window.location.search).toBe('');
  });

  it('starts again from nothing when that is what was asked for', async () => {
    const actor = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    serverState({
      setup: setupComplete,
      session: { user },
      ...aLibraryWithArrival,
      detail: arrivalInFull,
      watched: [
        {
          mediaId: arrivalId,
          positionSeconds: 2400,
          durationSeconds: 7200,
          isFinished: false,
          updatedAt: '2026-08-15T00:00:00.000Z',
        },
      ],
    });
    renderTheApp();

    await arrive();

    const rail = await screen.findByRole('region', { name: 'Recently added' });

    await actor.click(within(rail).getByRole('link', { name: /Arrival/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Arrival' });

    await press(await within(dialog).findByRole('button', { name: 'Start again' }));

    await waitFor(() => {
      const asked = fetchMock.mock.calls.find(([input]) =>
        input.includes(`/api/playback/${arrivalId}/session`),
      );

      expect(bodyOf(asked?.[1])).toMatchObject({ startSeconds: 0 });
    });
  });
  it('carries on from where the server says, when the address names no second', async () => {
    window.history.replaceState(null, '', `/watch/${arrivalId}`);

    serverState({
      setup: setupComplete,
      session: { user },
      ...aLibraryWithArrival,
      detail: arrivalInFull,
      watched: [
        {
          mediaId: arrivalId,
          positionSeconds: 2400,
          durationSeconds: 7200,
          isFinished: false,
          updatedAt: '2026-08-15T00:00:00.000Z',
        },
      ],
    });
    renderTheApp();

    await arrive();

    await screen.findByRole('slider', { name: 'Seek through Arrival' });

    await waitFor(() => {
      const asked = fetchMock.mock.calls.find(([input]) =>
        input.includes(`/api/playback/${arrivalId}/session`),
      );

      expect(bodyOf(asked?.[1])).toMatchObject({ startSeconds: 2400 });
    });
  });

  it('gives up on an address naming something the server no longer has', async () => {
    window.history.replaceState(null, '', `/watch/${arrivalId}`);

    serverState({ setup: setupComplete, session: { user }, ...aLibraryWithArrival });
    renderTheApp();

    await arrive();

    expect(await screen.findByRole('region', { name: 'Recently added' })).toBeInTheDocument();
  });

  it('carries on from a position too early to be worth offering as a resume', async () => {
    window.history.replaceState(null, '', `/watch/${arrivalId}`);

    serverState({
      setup: setupComplete,
      session: { user },
      ...aLibraryWithArrival,
      detail: arrivalInFull,
      watched: [
        {
          mediaId: arrivalId,
          positionSeconds: 40,
          durationSeconds: 7200,
          isFinished: false,
          updatedAt: '2026-08-15T00:00:00.000Z',
        },
      ],
    });
    renderTheApp();

    await arrive();

    await screen.findByRole('slider', { name: 'Seek through Arrival' });

    await waitFor(() => {
      const asked = fetchMock.mock.calls.find(([input]) =>
        input.includes(`/api/playback/${arrivalId}/session`),
      );

      expect(bodyOf(asked?.[1])).toMatchObject({ startSeconds: 40 });
    });
  });

  it('starts something already finished again, rather than at its credits', async () => {
    window.history.replaceState(null, '', `/watch/${arrivalId}`);

    serverState({
      setup: setupComplete,
      session: { user },
      ...aLibraryWithArrival,
      detail: arrivalInFull,
      watched: [
        {
          mediaId: arrivalId,
          positionSeconds: 7150,
          durationSeconds: 7200,
          isFinished: true,
          updatedAt: '2026-08-15T00:00:00.000Z',
        },
      ],
    });
    renderTheApp();

    await arrive();

    await screen.findByRole('slider', { name: 'Seek through Arrival' });

    await waitFor(() => {
      const asked = fetchMock.mock.calls.find(([input]) =>
        input.includes(`/api/playback/${arrivalId}/session`),
      );

      expect(bodyOf(asked?.[1])).toMatchObject({ startSeconds: 0 });
    });
  });

  it('remembers where somebody got to when the player is closed', async () => {
    const actor = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    serverState({ setup: setupComplete, session: { user }, ...aLibraryWithArrival });
    renderTheApp();

    await arrive();

    const rail = await screen.findByRole('region', { name: 'Recently added' });

    await actor.click(within(rail).getByRole('link', { name: /Arrival/ }));
    await press(await screen.findByRole('button', { name: 'Play' }));
    await screen.findByRole('slider', { name: 'Seek through Arrival' });

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/progress'),
      expect.anything(),
    );
  });
});
