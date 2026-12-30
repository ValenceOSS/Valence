import { NO_PROFILE_CONTROLS } from '@ValenceContracts/constants/NO_PROFILE_CONTROLS';
import { act, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadEveryPage } from '@ValenceScreens/testing/loadEveryPage';
import { renderTheApp } from '@ValenceScreens/testing/renderTheApp';
import { signedInOnThisPage } from '@ValenceScreens/phone/signedInOnThisPage';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import type { ScreenTimeStanding } from '@ValenceContracts/schemas/ScreenTime';
import { DEFAULT_DISCORD_PRESENCE } from '@ValenceContracts/schemas/DiscordPresence';
import { PLUS_JAKARTA_SANS_AS_STORED } from '@ValenceContracts/schemas/LetterFont';
import { theAudiobookPlayer } from '@ValenceClient/books/theAudiobookPlayer';
import { theMusicPlayer } from '@ValenceClient/music/theMusicPlayer';

const LONGER_THAN_THE_REST_TAKES_MS = 1500;

const fetchMock = vi.fn();

const authenticateWithPasskey = vi.hoisted(() => vi.fn());

const handBackToThePhone = vi.hoisted(() => vi.fn());

vi.mock('@ValenceClient/session/auth', async (actual) => ({
  ...(await actual<object>()),
  authenticateWithPasskey,
}));

vi.mock('@ValenceScreens/passkeys/isPasskeySupported', () => ({
  isPasskeySupported: () => true,
  describePasskeyUnavailability: () => null,
}));

vi.mock('@ValenceClient/phone/handBackToThePhone', () => ({ handBackToThePhone }));

vi.mock('@ValenceClient/realtime/getRealtimeClient', () => ({
  allowRealtimeClientToStart: () => undefined,
  getRealtimeClient: () => ({
    start: () => undefined,
    stop: () => undefined,
    subscribe: () => () => undefined,
    identify: () => undefined,
    onResumed: () => () => undefined,
    isLive: () => true,
    connectionId: () => 'me',
    sendParty: () => undefined,
    askClock: () => undefined,
    onClockTell: () => () => undefined,
    onRefused: () => () => undefined,
    onNeedsPassword: () => () => undefined,
  }),
}));

const SETUP = {
  isComplete: true,
  detectedOrigin: 'http://local.dev',
  isSecureContext: true,
  suggestedTrustedOrigins: [],
};

const OPERATOR = {
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Operator',
  email: 'operator@valence.test',
  emailVerified: true,
  role: 'admin',
};

const aProfile = (id: string, name: string, hasPin = false): ViewerProfile => ({
  id,
  name,
  colour: '#3a8ee8',
  avatar: { kind: 'initial', font: PLUS_JAKARTA_SANS_AS_STORED },
  askStillWatchingAfter: 4,
  showsWhatIamWatching: false,
  discordPresence: DEFAULT_DISCORD_PRESENCE,
  prefersBestCopy: false,
  showsSeasonalRows: true,
  skipsIntros: false,
  showsOnScreen: true,
  language: null,
  isOwner: name === 'Operator',
  hasPin,
  ...NO_PROFILE_CONTROLS,
  mayRequest: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});

const ONLY = aProfile('00000000-0000-4000-8000-000000000011', 'Operator');

const SAM = aProfile('00000000-0000-4000-8000-000000000012', 'Sam');

const ok = (body: object | null) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });

const HOUSEHOLD = {
  name: 'Operator',
  colour: '#3ac47d',
  avatar: { kind: 'initial', font: PLUS_JAKARTA_SANS_AS_STORED },
  updatedAt: '2026-09-18T00:00:00.000Z',
};

const serverWith = (
  session: object | null,
  isOnboarded = true,
  {
    isFlowOpen = false,
    isAdministrator = true,
    profiles = [ONLY],
    chosenProfileId = ONLY.id,
    screenTime = null,
    screenTimeAnswer = null,
  }: {
    isFlowOpen?: boolean;
    isAdministrator?: boolean;
    profiles?: ViewerProfile[];
    chosenProfileId?: string | null;
    screenTime?: ScreenTimeStanding | null;
    screenTimeAnswer?: Promise<Response> | null;
  } = {},
) => {
  fetchMock.mockImplementation((asked: string) => {
    const input = new URL(asked, 'http://localhost:3000').pathname;

    if (input === '/api/setup/status') {
      return Promise.resolve(ok({ ...SETUP, isFlowOpen }));
    }

    if (input === '/api/account/permissions') {
      return Promise.resolve(ok({ permissions: [], isAdministrator }));
    }

    if (input === '/api/account/onboarding') {
      return Promise.resolve(ok({ isOnboarded, household: HOUSEHOLD }));
    }

    if (input.startsWith('/api/libraries')) {
      return Promise.resolve(ok([]));
    }

    if (input.startsWith('/api/profiles/everyone')) {
      return Promise.resolve(ok({ profiles: [] }));
    }

    if (input === '/api/profiles/screen-time' && screenTimeAnswer !== null) {
      return screenTimeAnswer;
    }

    if (input === '/api/profiles/screen-time' && screenTime !== null) {
      return Promise.resolve(ok(screenTime));
    }

    if (input === '/api/profiles') {
      return Promise.resolve(ok({ profiles, chosenProfileId }));
    }

    if (input.startsWith('/api/auth/get-session')) {
      return Promise.resolve(ok(session));
    }

    return Promise.resolve(ok(session));
  });
};

beforeEach(() => {
  window.history.replaceState(null, '', '/');
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

beforeAll(loadEveryPage, 60_000);

describe('SignedIn', () => {
  it('asks who is watching when nobody is', async () => {
    serverWith(null);
    renderTheApp();

    expect(await screen.findByRole('main')).toBeInTheDocument();

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith('/api/profiles/everyone', expect.anything());
    });
  });

  it('says the server is unreachable rather than asking somebody to sign in again', async () => {
    fetchMock.mockImplementation((input: string) =>
      input === '/api/setup/status'
        ? Promise.resolve(ok(SETUP))
        : Promise.reject(new Error('offline')),
    );

    renderTheApp();

    expect(
      await screen.findByRole('heading', { name: 'Can’t connect to Valence' }),
    ).toBeInTheDocument();
  });

  it('draws the pages beneath it once somebody is signed in', async () => {
    serverWith({ user: OPERATOR });

    renderTheApp();

    expect(await screen.findByRole('navigation', { name: 'Sections' })).toBeInTheDocument();
  });

  it('asks who is watching on an account more than one person shares, before the pages', async () => {
    serverWith({ user: OPERATOR }, true, { profiles: [ONLY, SAM], chosenProfileId: null });

    renderTheApp();

    expect(await screen.findByRole('heading', { name: 'Operator’s profiles' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sam/ })).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Sections' })).not.toBeInTheDocument();
  });

  it('asks even on an account with one profile, where that profile has a PIN', async () => {
    serverWith({ user: OPERATOR }, true, {
      profiles: [aProfile(ONLY.id, 'Operator', true)],
      chosenProfileId: null,
    });

    renderTheApp();

    expect(await screen.findByRole('heading', { name: 'Operator’s profiles' })).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Sections' })).not.toBeInTheDocument();
  });

  it('goes straight in on an account with one profile and no PIN, there being nobody else', async () => {
    serverWith({ user: OPERATOR }, true, { chosenProfileId: null });

    renderTheApp();

    expect(await screen.findByRole('navigation', { name: 'Sections' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Operator’s profiles' })).not.toBeInTheDocument();
  });

  it('shows only that screen time is up, in place of the pages, once it is', async () => {
    serverWith({ user: OPERATOR }, true, {
      screenTime: {
        state: 'up',
        allowanceSeconds: 3600,
        usedSeconds: 3600,
        leftSeconds: 0,
        bedtime: null,
        secondsUntilChange: 3600,
        mayAskForMore: true,
      },
    });

    renderTheApp();

    expect(await screen.findByRole('heading', { name: 'That’s it for today' })).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Sections' })).not.toBeInTheDocument();
  });

  it('keeps the splash screen waiting until it knows how screen time stands', async () => {
    let answer: (response: Response) => void = () => undefined;

    serverWith({ user: OPERATOR }, true, {
      screenTimeAnswer: new Promise((settle) => {
        answer = settle;
      }),
    });

    const { container } = renderTheApp();

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith('/api/profiles/screen-time', expect.anything());
    });
    await act(async () => {
      await new Promise((passed) => {
        setTimeout(passed, LONGER_THAN_THE_REST_TAKES_MS);
      });
    });
    expect(screen.getByRole('progressbar', { hidden: true })).toBeInTheDocument();
    expect(container.querySelector('[data-splash-name]')).toHaveStyle({ width: '0px' });
    expect(screen.queryByRole('navigation', { name: 'Sections' })).not.toBeInTheDocument();

    answer(ok(null));

    expect(await screen.findByRole('navigation', { name: 'Sections' })).toBeInTheDocument();
  });

  it('stops the music and the audiobook once screen time is up', async () => {
    serverWith({ user: OPERATOR }, true, {
      screenTime: {
        state: 'up',
        allowanceSeconds: 3600,
        usedSeconds: 3600,
        leftSeconds: 0,
        bedtime: null,
        secondsUntilChange: 3600,
        mayAskForMore: true,
      },
    });

    const music = vi.spyOn(theMusicPlayer(), 'pause');
    const book = vi.spyOn(theAudiobookPlayer(), 'pause');

    renderTheApp();

    expect(await screen.findByRole('heading', { name: 'That’s it for today' })).toBeInTheDocument();
    await waitFor(() => {
      expect(book).toHaveBeenCalled();
    });
    expect(music).toHaveBeenCalled();
    music.mockRestore();
    book.mockRestore();
  });

  it('sets the household up before anything else when nobody has', async () => {
    serverWith({ user: OPERATOR }, false);

    renderTheApp();

    expect(await screen.findByRole('heading', { name: 'Set up your account' })).toBeInTheDocument();

    expect(screen.queryByRole('navigation', { name: 'Sections' })).not.toBeInTheDocument();
  });

  it('shows an administrator who left first-run setup the rest of it, from their profile', async () => {
    serverWith({ user: OPERATOR }, true, { isFlowOpen: true, isAdministrator: true });

    renderTheApp();

    expect(await screen.findByRole('heading', { name: 'Your profile' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Set up Valence' })).not.toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Sections' })).not.toBeInTheDocument();
  });

  it('lets somebody who is not an administrator in while setup is still open', async () => {
    serverWith({ user: OPERATOR }, true, { isFlowOpen: true, isAdministrator: false });

    renderTheApp();

    expect(await screen.findByRole('navigation', { name: 'Sections' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Your profile' })).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith('/api/account/permissions', expect.anything());
  });

  it('lets an administrator in once setup has been finished', async () => {
    serverWith({ user: OPERATOR }, true, { isFlowOpen: false, isAdministrator: true });

    renderTheApp();

    expect(await screen.findByRole('navigation', { name: 'Sections' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Your profile' })).not.toBeInTheDocument();
  });

  it('asks again after a reload, because finishing is what the server was told', async () => {
    serverWith({ user: OPERATOR }, false);

    const first = renderTheApp();

    expect(await screen.findByRole('heading', { name: 'Set up your account' })).toBeInTheDocument();

    first.unmount();

    renderTheApp();

    expect(await screen.findByRole('heading', { name: 'Set up your account' })).toBeInTheDocument();
  });

  it('lets somebody through rather than stranding them when the answer cannot be had', async () => {
    fetchMock.mockImplementation((asked: string) => {
      const input = new URL(asked, 'http://localhost:3000').pathname;

      if (input === '/api/setup/status') {
        return Promise.resolve(ok(SETUP));
      }

      if (input === '/api/account/onboarding') {
        return Promise.reject(new Error('offline'));
      }

      if (input === '/api/profiles') {
        return Promise.resolve(ok({ profiles: [ONLY], chosenProfileId: ONLY.id }));
      }

      if (input.startsWith('/api/libraries')) {
        return Promise.resolve(ok([]));
      }

      return Promise.resolve(ok({ user: OPERATOR }));
    });

    renderTheApp();

    expect(await screen.findByRole('navigation', { name: 'Sections' })).toBeInTheDocument();
  });

  it('signs somebody in for the phone app with a passkey, and hands it straight back', async () => {
    window.history.replaceState(null, '', `/phone-sign-in?challenge=${'a'.repeat(64)}`);
    serverWith(null);
    handBackToThePhone.mockReset().mockResolvedValue(null);
    authenticateWithPasskey.mockReset().mockImplementation(() => {
      serverWith({ user: OPERATOR });

      return Promise.resolve({ kind: 'signedIn' });
    });

    renderTheApp();

    expect(await screen.findByRole('heading', { name: 'Sign in to the app' })).toBeInTheDocument();

    await waitFor(() => {
      expect(handBackToThePhone).toHaveBeenCalledWith('a'.repeat(64), null);
    });
    expect(window.location.pathname).toBe('/phone-sign-in');
  });

  it('does not keep a sign-in on the phone page for later when nothing asked for it', async () => {
    window.history.replaceState(null, '', '/phone-sign-in');
    signedInOnThisPage.forget();
    serverWith(null);
    handBackToThePhone.mockReset().mockResolvedValue(null);
    authenticateWithPasskey.mockReset().mockImplementation(() => {
      serverWith({ user: OPERATOR });

      return Promise.resolve({ kind: 'signedIn' });
    });

    renderTheApp();

    await waitFor(() => {
      expect(authenticateWithPasskey).toHaveBeenCalled();
    });
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Use a passkey' })).not.toBeInTheDocument();
    });
    expect(signedInOnThisPage.read()).toBe(false);
    expect(handBackToThePhone).not.toHaveBeenCalled();
  });
});
