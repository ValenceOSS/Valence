import { NO_PROFILE_CONTROLS } from '@ValenceContracts/constants/NO_PROFILE_CONTROLS';
import { StrictMode } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ProfileGate } from './ProfileGate';
import { authenticateWithPasskey, signInWithUsernameOrEmail } from '@ValenceClient/session/auth';
import { isPasskeySupported } from '@ValenceScreens/passkeys/isPasskeySupported';
import { chosenTheme } from '@ValenceClient/shell/theme';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import { DEFAULT_DISCORD_PRESENCE } from '@ValenceContracts/schemas/DiscordPresence';
import { PLUS_JAKARTA_SANS_AS_STORED } from '@ValenceContracts/schemas/LetterFont';

const profileOf = (name: string, at: number): ViewerProfile => ({
  id: `00000000-0000-4000-8000-${at.toString().padStart(12, '0')}`,
  name,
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
  ...NO_PROFILE_CONTROLS,
  mayRequest: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});

const HOUSEHOLD = ['Marques', 'Sam', 'Mum'].map(profileOf);

const many = (count: number): ViewerProfile[] =>
  Array.from({ length: count }, (_ignored, at) => profileOf(`Person ${(at + 1).toString()}`, at));

vi.mock('@ValenceClient/session/auth', () => ({
  authenticateWithPasskey: vi.fn(),
  signInWithUsernameOrEmail: vi.fn(),
  signOut: vi.fn().mockResolvedValue(true),
}));

vi.mock('@ValenceScreens/passkeys/isPasskeySupported', () => ({
  isPasskeySupported: vi.fn(),
}));

const passkeyMock = vi.mocked(authenticateWithPasskey);
const signInWithUsernameOrEmailMock = vi.mocked(signInWithUsernameOrEmail);
const passkeySupportedMock = vi.mocked(isPasskeySupported);

const fetchMock = vi.fn();

/**
 * Answers the two things the gate reads on arrival, and the sign-in it makes.
 */
const serverWith = (
  everyone: ViewerProfile[] | 'refused',
  signIn: { ok: boolean; body?: string } = { ok: true },
  splashscreen: string | null = null,
) => {
  fetchMock.mockImplementation((input: string) => {
    if (input.includes('/everyone')) {
      return Promise.resolve(
        everyone === 'refused'
          ? new Response(JSON.stringify({ error: 'You’re not signed in.' }), {
              status: 401,
              headers: { 'content-type': 'application/json' },
            })
          : new Response(JSON.stringify({ profiles: everyone, splashscreen }), {
              status: 200,
              headers: { 'content-type': 'application/json' },
            }),
      );
    }

    if (input.includes('/health')) {
      return Promise.resolve({ ok: true, json: () => Promise.resolve({ version: '1.4.2' }) });
    }

    return Promise.resolve(
      new Response(signIn.body ?? '{}', {
        status: signIn.ok ? 200 : 401,
        headers: { 'content-type': 'application/json' },
      }),
    );
  });
};

/**
 * Lets the wordmark finish holding the screen, which it does before anything else is drawn.
 */
const arrive = async () => {
  for (let pass = 0; pass < 4; pass += 1) {
    await act(async () => {
      vi.advanceTimersByTime(1500);
      await Promise.resolve();
      await Promise.resolve();
    });
  }
};

beforeEach(() => {
  window.history.replaceState({}, '', '/');
  vi.useFakeTimers({ shouldAdvanceTime: true });
  fetchMock.mockReset();
  signInWithUsernameOrEmailMock.mockReset();
  signInWithUsernameOrEmailMock.mockResolvedValue({ kind: 'signedIn' });
  serverWith(HOUSEHOLD);
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('ProfileGate', () => {
  it('opens on the wordmark before it asks anything', () => {
    renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} />);

    expect(screen.queryByText('Who’s watching?')).not.toBeInTheDocument();
  });

  it('asks who is watching once the wordmark has moved aside', async () => {
    renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} />);

    await arrive();

    expect(screen.getByText('Who’s watching?')).toBeInTheDocument();
  });

  it('shows everybody who could sign in', async () => {
    renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} />);

    await arrive();

    expect(screen.getByRole('button', { name: /Marques/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sam/ })).toBeInTheDocument();
  });

  it('draws the picture the household chose behind the faces', async () => {
    serverWith(HOUSEHOLD, { ok: true }, '/api/splashscreen?v=a.jpg');

    const { container } = renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} />);

    await arrive();

    expect(container.querySelector('img[src="/api/splashscreen?v=a.jpg"]')).not.toBeNull();
  });

  it('keeps its own ground where no picture was chosen', async () => {
    const { container } = renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} />);

    await arrive();

    expect(container.querySelector('img[src^="/api/splashscreen"]')).toBeNull();
  });

  describe('a server that does not show who lives here', () => {
    it('asks for a username or an address instead of a wall of faces', async () => {
      serverWith('refused');

      renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} />);

      await arrive();

      expect(screen.getByLabelText('Username or email')).toBeInTheDocument();
      expect(screen.getByLabelText('Password')).toBeInTheDocument();
      expect(screen.queryByText('Who’s watching?')).not.toBeInTheDocument();
    });

    it('does not sit on the spinner, which is what a refusal used to look like', async () => {
      serverWith('refused');

      renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} />);

      await arrive();

      expect(screen.queryByText('Loading profiles')).not.toBeInTheDocument();
    });

    it('signs in with the address and password', async () => {
      const onSignedIn = vi.fn();
      const actor = userEvent.setup({ delay: null, advanceTimers: vi.advanceTimersByTime });

      serverWith('refused');

      renderInAnAddress(<ProfileGate onSignedIn={onSignedIn} />);

      await arrive();

      await actor.type(screen.getByLabelText('Username or email'), 'operator@valence.test');
      await actor.type(screen.getByLabelText('Password'), 'a-password');
      await actor.click(screen.getByRole('button', { name: /Sign in/ }));

      await waitFor(() => {
        expect(onSignedIn).toHaveBeenCalled();
      });
    });

    it('signs in with a username just the same', async () => {
      const actor = userEvent.setup({ delay: null, advanceTimers: vi.advanceTimersByTime });

      serverWith('refused');

      renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} />);

      await arrive();

      await actor.type(screen.getByLabelText('Username or email'), 'operator');
      await actor.type(screen.getByLabelText('Password'), 'a-password');
      await actor.click(screen.getByRole('button', { name: /Sign in/ }));

      await waitFor(() => {
        expect(signInWithUsernameOrEmailMock).toHaveBeenCalledWith('operator', 'a-password');
      });
    });

    it('puts the cursor in the username straight away', async () => {
      serverWith('refused');

      renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} />);

      await arrive();

      expect(screen.getByLabelText('Username or email')).toHaveFocus();
    });

    it('asks for whatever is missing rather than greying out the button', async () => {
      const actor = userEvent.setup({ delay: null, advanceTimers: vi.advanceTimersByTime });

      serverWith('refused');

      renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} />);

      await arrive();
      await actor.click(screen.getByRole('button', { name: /Sign in/ }));

      expect(screen.getByLabelText('Username or email')).toHaveAccessibleDescription(
        'Enter your username or email address.',
      );
      expect(screen.getByLabelText('Username or email')).toHaveFocus();

      await actor.type(screen.getByLabelText('Username or email'), 'operator');
      await actor.click(screen.getByRole('button', { name: /Sign in/ }));

      expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('Enter your password.');
      expect(screen.getByLabelText('Password')).toHaveFocus();
      expect(signInWithUsernameOrEmailMock).not.toHaveBeenCalled();
    });
  });

  it('asks only for a password once a face is picked, never for an address', async () => {
    const actor = userEvent.setup({ delay: null, advanceTimers: vi.advanceTimersByTime });

    renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} />);

    await arrive();
    await actor.click(screen.getByRole('button', { name: /Marques/ }));

    expect(screen.getByLabelText('Password')).toBeInTheDocument();
    expect(screen.queryByLabelText(/mail/i)).not.toBeInTheDocument();
  });

  it('signs in as the face that was picked', async () => {
    const onSignedIn = vi.fn();
    const actor = userEvent.setup({ delay: null, advanceTimers: vi.advanceTimersByTime });

    renderInAnAddress(<ProfileGate onSignedIn={onSignedIn} />);

    await arrive();
    await actor.click(screen.getByRole('button', { name: /Marques/ }));
    await actor.type(screen.getByLabelText('Password'), 'a password');
    await actor.click(screen.getByRole('button', { name: /Sign in/ }));

    await waitFor(() => {
      expect(onSignedIn).toHaveBeenCalledOnce();
    });
  });

  it('asks for a code after the password when an account has one', async () => {
    serverWith(HOUSEHOLD, { ok: true, body: JSON.stringify({ twoFactorRedirect: true }) });

    const onSignedIn = vi.fn();
    const actor = userEvent.setup({ delay: null, advanceTimers: vi.advanceTimersByTime });

    renderInAnAddress(<ProfileGate onSignedIn={onSignedIn} />);

    await arrive();
    await actor.click(screen.getByRole('button', { name: /Marques/ }));
    await actor.type(screen.getByLabelText('Password'), 'a password');
    await actor.click(screen.getByRole('button', { name: /Sign in/ }));

    await waitFor(() => {
      expect(screen.getByLabelText('Authenticator code')).toBeInTheDocument();
    });

    expect(onSignedIn).not.toHaveBeenCalled();
  });

  it('keeps the portrait while asking for a code, so it is plainly the same person', async () => {
    serverWith(HOUSEHOLD, { ok: true, body: JSON.stringify({ twoFactorRedirect: true }) });

    const actor = userEvent.setup({ delay: null, advanceTimers: vi.advanceTimersByTime });

    renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} />);

    await arrive();
    await actor.click(screen.getByRole('button', { name: /Marques/ }));
    await actor.type(screen.getByLabelText('Password'), 'a password');
    await actor.click(screen.getByRole('button', { name: /Sign in/ }));

    await waitFor(() => {
      expect(screen.getByText('Marques')).toBeInTheDocument();
    });
  });

  it('says it was the password when it was, rather than failing silently', async () => {
    serverWith(HOUSEHOLD, { ok: false });

    const actor = userEvent.setup({ delay: null, advanceTimers: vi.advanceTimersByTime });

    renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} />);

    await arrive();
    await actor.click(screen.getByRole('button', { name: /Marques/ }));
    await actor.type(screen.getByLabelText('Password'), 'wrong');
    await actor.click(screen.getByRole('button', { name: /Sign in/ }));

    expect(
      await screen.findByText(
        'That password didn’t work. Try again, or reset it if you’ve forgotten it.',
      ),
    ).toBeInTheDocument();
  });

  it('will not send an empty password, and says so where the password goes', async () => {
    const actor = userEvent.setup({ delay: null, advanceTimers: vi.advanceTimersByTime });

    renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} />);

    await arrive();
    await actor.click(screen.getByRole('button', { name: /Marques/ }));
    fetchMock.mockClear();
    await actor.click(screen.getByRole('button', { name: /Sign in/ }));

    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('Enter your password.');
    expect(screen.getByLabelText('Password')).toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalledWith(
      expect.stringContaining('/sign-in'),
      expect.anything(),
    );
  });

  it('puts the cursor in the password as soon as a face is picked', async () => {
    const actor = userEvent.setup({ delay: null, advanceTimers: vi.advanceTimersByTime });

    renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} />);

    await arrive();
    await actor.click(screen.getByRole('button', { name: /Marques/ }));

    expect(screen.getByLabelText('Password')).toHaveFocus();
  });

  it('leaves the arrow keys alone outside the faces, so the theme can still be chosen', async () => {
    renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} />);

    await arrive();

    const heard = new KeyboardEvent('keydown', {
      key: 'ArrowRight',
      bubbles: true,
      cancelable: true,
    });

    document.body.dispatchEvent(heard);

    expect(heard.defaultPrevented).toBe(false);
  });

  it('keeps only one face in the tab order, the arrows moving between them', async () => {
    renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} />);

    await arrive();

    expect(screen.getByRole('button', { name: /Marques/ })).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('button', { name: /Sam/ })).toHaveAttribute('tabindex', '-1');
  });

  it('asks straight away for the profile somebody already chose elsewhere', async () => {
    renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} startsAs={HOUSEHOLD[1]?.id ?? null} />);

    await arrive();

    expect(screen.getByLabelText('Password')).toBeInTheDocument();
    expect(screen.getByText('Sam')).toBeInTheDocument();
    expect(screen.queryByText('Who’s watching?')).not.toBeInTheDocument();
  });

  it('moves to another profile it is told of, while it stays open', async () => {
    const drawn = renderInAnAddress(
      <ProfileGate onSignedIn={vi.fn()} startsAs={HOUSEHOLD[1]?.id ?? null} />,
    );

    await arrive();

    drawn.rerender(<ProfileGate onSignedIn={vi.fn()} startsAs={HOUSEHOLD[2]?.id ?? null} />);
    await arrive();

    expect(screen.getByText('Mum')).toBeInTheDocument();
    expect(screen.queryByText('Sam')).not.toBeInTheDocument();
  });

  it('asks who is watching where the profile it was told of is not here', async () => {
    renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} startsAs="somebody-gone" />);

    await arrive();

    expect(screen.getByText('Who’s watching?')).toBeInTheDocument();
  });

  it('goes back to the wall when somebody picked the wrong person', async () => {
    const actor = userEvent.setup({ delay: null, advanceTimers: vi.advanceTimersByTime });

    renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} />);

    await arrive();
    await actor.click(screen.getByRole('button', { name: /Marques/ }));
    await actor.click(screen.getByRole('button', { name: 'Someone else' }));

    expect(screen.getByText('Who’s watching?')).toBeInTheDocument();
  });

  it('says in words how to go back, above the portrait', async () => {
    const actor = userEvent.setup({ delay: null, advanceTimers: vi.advanceTimersByTime });

    renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} />);

    await arrive();
    await actor.click(screen.getByRole('button', { name: /Marques/ }));

    const back = screen.getByRole('button', { name: 'Someone else' });
    const name = screen.getByRole('heading', { name: 'Marques' });

    expect(back).toHaveTextContent('Someone else');
    expect(back.compareDocumentPosition(name) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('goes back on escape, which is what everybody tries', async () => {
    const actor = userEvent.setup({ delay: null, advanceTimers: vi.advanceTimersByTime });

    renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} />);

    await arrive();
    await actor.click(screen.getByRole('button', { name: /Marques/ }));
    await actor.keyboard('{Escape}');

    expect(screen.getByText('Who’s watching?')).toBeInTheDocument();
  });

  it('lays the pages of a large household side by side, in a strip that settles on whole pages', async () => {
    serverWith(many(15));

    renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} />);

    await arrive();

    const first = screen.getByRole('button', { name: /Person 1$/ }).closest('ul');
    const second = screen.getByRole('button', { name: /Person 15/ }).closest('ul');

    expect(first).not.toBe(second);
    expect(first?.querySelectorAll('button')).toHaveLength(6);
    expect(first).toHaveClass('snap-start', 'snap-always');
    expect(first?.parentElement).toHaveClass('overflow-x-auto', 'snap-x', 'snap-mandatory');
  });

  it('scrolls on a whole page with the arrow', async () => {
    serverWith(many(15));

    const actor = userEvent.setup({ delay: null, advanceTimers: vi.advanceTimersByTime });

    renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} />);

    await arrive();

    const first = screen.getByRole('button', { name: /Person 1$/ }).closest('ul');
    const strip = first?.parentElement;
    const scrollTo = vi.fn();

    if (first !== null && strip !== null && strip !== undefined) {
      Object.defineProperty(strip, 'scrollWidth', { configurable: true, value: 1600 });
      Object.defineProperty(strip, 'clientWidth', { configurable: true, value: 800 });
      Object.defineProperty(first, 'offsetWidth', { configurable: true, value: 800 });
      strip.scrollTo = scrollTo;
      fireEvent.scroll(strip);
    }

    await actor.click(screen.getByRole('button', { name: 'Next' }));

    expect(scrollTo).toHaveBeenCalledWith({ left: 800, behavior: 'smooth' });
  });

  it('lowers everybody else while one face is pointed at, as a cast list lights its lead', async () => {
    renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} />);

    await arrive();
    fireEvent.pointerEnter(screen.getByRole('button', { name: /Sam/ }));

    expect(screen.getByRole('button', { name: /Marques/ }).closest('li')).toHaveClass('opacity-45');
    expect(screen.getByRole('button', { name: /Sam/ }).closest('li')).not.toHaveClass('opacity-45');
  });

  it('fades the end of the strip only while more faces follow it', async () => {
    serverWith(many(15));

    renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} />);

    await arrive();

    const strip = screen.getByRole('button', { name: /Person 1$/ }).closest('ul')?.parentElement;

    if (strip !== null && strip !== undefined) {
      Object.defineProperty(strip, 'scrollWidth', { configurable: true, value: 1600 });
      Object.defineProperty(strip, 'clientWidth', { configurable: true, value: 800 });
      fireEvent.scroll(strip);
    }

    await waitFor(() => {
      expect(strip?.className).toContain('mask-');
    });
  });

  it('does not offer paging to a household that fits', async () => {
    renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} />);

    await arrive();

    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  });

  it('moves through the faces from the keyboard, for somebody holding a remote', async () => {
    const actor = userEvent.setup({ delay: null, advanceTimers: vi.advanceTimersByTime });

    renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} />);

    await arrive();
    await actor.keyboard('{ArrowRight}');

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Sam/ })).toHaveFocus();
    });
  });

  it('follows the keyboard along the row rather than making somebody find the arrows', async () => {
    serverWith(many(15));

    const actor = userEvent.setup({ delay: null, advanceTimers: vi.advanceTimersByTime });

    renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} />);

    await arrive();

    for (let step = 0; step < 10; step += 1) {
      await actor.keyboard('{ArrowRight}');
    }

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Person 11/ })).toHaveFocus();
    });
  });

  it('says which version is running, since somebody self-hosting wants to know', async () => {
    renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} />);

    await arrive();

    await waitFor(() => {
      expect(screen.getByText(/1\.4\.2/)).toBeInTheDocument();
    });
  });

  it('calls the instance whatever it is called', async () => {
    renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} name="The Cinema" />);

    await arrive();

    expect(screen.getAllByText(/The Cinema/).length).toBeGreaterThan(0);
  });
});

describe('signing in with a passkey instead of a password', () => {
  const askedForAPassword = async () => {
    const actor = userEvent.setup({ delay: null, advanceTimers: vi.advanceTimersByTime });

    passkeySupportedMock.mockReturnValue(true);
    serverWith(HOUSEHOLD);

    renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} />);

    await arrive();
    await actor.click(screen.getByRole('button', { name: /Marques/ }));

    return actor;
  };

  it('offers a passkey when the browser has them', async () => {
    await askedForAPassword();

    expect(
      await screen.findByRole('button', { name: /Use a passkey instead/ }),
    ).toBeInTheDocument();
  });

  it('offers nothing of the sort when the browser has none', async () => {
    const actor = userEvent.setup({ delay: null, advanceTimers: vi.advanceTimersByTime });

    passkeySupportedMock.mockReturnValue(false);
    serverWith(HOUSEHOLD);

    renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} />);

    await arrive();
    await actor.click(screen.getByRole('button', { name: /Marques/ }));

    expect(screen.queryByRole('button', { name: /Use a passkey instead/ })).not.toBeInTheDocument();
  });

  it('lets somebody in when the passkey is accepted', async () => {
    const onSignedIn = vi.fn();
    const actor = userEvent.setup({ delay: null, advanceTimers: vi.advanceTimersByTime });

    passkeySupportedMock.mockReturnValue(true);
    passkeyMock.mockResolvedValue({ kind: 'signedIn' });
    serverWith(HOUSEHOLD);

    renderInAnAddress(<ProfileGate onSignedIn={onSignedIn} />);

    await arrive();
    await actor.click(screen.getByRole('button', { name: /Marques/ }));
    await actor.click(screen.getByRole('button', { name: /Use a passkey instead/ }));

    await waitFor(() => {
      expect(onSignedIn).toHaveBeenCalled();
    });
  });

  it('says what went wrong when the passkey was refused', async () => {
    const actor = await askedForAPassword();

    passkeyMock.mockResolvedValue({ kind: 'failed', reason: 'That key is not for this account.' });

    await actor.click(screen.getByRole('button', { name: /Use a passkey instead/ }));

    expect(await screen.findByText('That key is not for this account.')).toBeInTheDocument();
  });

  it('says nothing at all when somebody changed their mind', async () => {
    const onSignedIn = vi.fn();
    const actor = userEvent.setup({ delay: null, advanceTimers: vi.advanceTimersByTime });

    passkeySupportedMock.mockReturnValue(true);
    passkeyMock.mockResolvedValue({ kind: 'cancelled' });
    serverWith(HOUSEHOLD);

    renderInAnAddress(<ProfileGate onSignedIn={onSignedIn} />);

    await arrive();
    await actor.click(screen.getByRole('button', { name: /Marques/ }));
    await actor.click(screen.getByRole('button', { name: /Use a passkey instead/ }));

    await waitFor(() => {
      expect(passkeyMock).toHaveBeenCalled();
    });

    expect(onSignedIn).not.toHaveBeenCalled();
  });
});

describe('opened from the phone app, leading with a passkey', () => {
  it('asks for a passkey as it opens, and lets somebody in with it', async () => {
    const onSignedIn = vi.fn();

    passkeySupportedMock.mockReturnValue(true);
    passkeyMock.mockReset().mockResolvedValue({ kind: 'signedIn' });

    renderInAnAddress(<ProfileGate onSignedIn={onSignedIn} leadsWithPasskey />);

    expect(screen.getByText('Sign in to the app')).toBeInTheDocument();

    await waitFor(() => {
      expect(onSignedIn).toHaveBeenCalled();
    });
    expect(passkeyMock).toHaveBeenCalledTimes(1);
  });

  it('keeps quiet when the first ask is refused before anything was touched', async () => {
    passkeySupportedMock.mockReturnValue(true);
    passkeyMock.mockReset().mockResolvedValue({ kind: 'failed', reason: 'Not allowed.' });

    renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} leadsWithPasskey />);

    await waitFor(() => {
      expect(passkeyMock).toHaveBeenCalledTimes(1);
    });
    expect(screen.queryByText('Not allowed.')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Use a passkey/ })).toBeInTheDocument();
  });

  it('says what went wrong when a passkey asked for by hand is refused', async () => {
    const actor = userEvent.setup({ delay: null, advanceTimers: vi.advanceTimersByTime });

    passkeySupportedMock.mockReturnValue(true);
    passkeyMock.mockReset().mockResolvedValue({ kind: 'failed', reason: 'Not allowed.' });

    renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} leadsWithPasskey />);

    await actor.click(await screen.findByRole('button', { name: /Use a passkey/ }));

    expect(await screen.findByText('Not allowed.')).toBeInTheDocument();
  });

  it('goes to the usual ways in for somebody without one', async () => {
    const actor = userEvent.setup({ delay: null, advanceTimers: vi.advanceTimersByTime });

    passkeySupportedMock.mockReturnValue(true);
    passkeyMock.mockReset().mockResolvedValue({ kind: 'cancelled' });

    renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} leadsWithPasskey />);

    await actor.click(screen.getByRole('button', { name: 'Other ways to sign in' }));
    await arrive();

    expect(screen.getByText('Who’s watching?')).toBeInTheDocument();
  });

  it('says nothing of a passkey refused after somebody moved on to another way in', async () => {
    const actor = userEvent.setup({ delay: null, advanceTimers: vi.advanceTimersByTime });
    let refuse: (outcome: { kind: 'failed'; reason: string }) => void = () => undefined;

    passkeySupportedMock.mockReturnValue(true);
    passkeyMock.mockReset().mockImplementation(
      () =>
        new Promise((settle) => {
          refuse = settle;
        }),
    );

    renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} leadsWithPasskey />);

    await actor.click(screen.getByRole('button', { name: /Use a passkey/ }));
    await actor.click(screen.getByRole('button', { name: 'Other ways to sign in' }));
    await act(async () => {
      refuse({ kind: 'failed', reason: 'Too late.' });
      await Promise.resolve();
    });
    await arrive();

    expect(screen.queryByText('Too late.')).not.toBeInTheDocument();
    expect(screen.getByText('Who’s watching?')).toBeInTheDocument();
  });

  it('still lets somebody in under strict mode, which sets it up twice', async () => {
    const onSignedIn = vi.fn();

    passkeySupportedMock.mockReturnValue(true);
    passkeyMock.mockReset().mockResolvedValue({ kind: 'signedIn' });

    render(
      <StrictMode>
        <QueryClientProvider client={new QueryClient()}>
          <ProfileGate onSignedIn={onSignedIn} leadsWithPasskey />
        </QueryClientProvider>
      </StrictMode>,
    );

    await waitFor(() => {
      expect(onSignedIn).toHaveBeenCalled();
    });
  });

  it('lets nobody in once it has gone', async () => {
    const onSignedIn = vi.fn();
    let accept: (outcome: { kind: 'signedIn' }) => void = () => undefined;

    passkeySupportedMock.mockReturnValue(true);
    passkeyMock.mockReset().mockImplementation(
      () =>
        new Promise((settle) => {
          accept = settle;
        }),
    );

    const drawn = renderInAnAddress(<ProfileGate onSignedIn={onSignedIn} leadsWithPasskey />);

    drawn.unmount();
    await act(async () => {
      accept({ kind: 'signedIn' });
      await Promise.resolve();
    });

    expect(onSignedIn).not.toHaveBeenCalled();
  });

  it('opens on the usual ways in where the browser has no passkeys', async () => {
    passkeySupportedMock.mockReturnValue(false);

    renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} leadsWithPasskey />);

    await arrive();

    expect(screen.queryByText('Sign in to the app')).not.toBeInTheDocument();
    expect(screen.getByText('Who’s watching?')).toBeInTheDocument();
  });
});

describe('shown inside the desktop client', () => {
  it('offers a different server, which is the one thing a window can do and a browser cannot', async () => {
    document.documentElement.dataset['valenceDesktop'] = 'true';

    renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} />);
    await arrive();

    expect(screen.getByRole('button', { name: 'Change server' })).toBeInTheDocument();

    delete document.documentElement.dataset['valenceDesktop'];
  });

  it('asks the window when it is chosen', async () => {
    const heard = vi.fn();
    document.documentElement.dataset['valenceDesktop'] = 'true';
    document.addEventListener('valence:change-server', heard);

    renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} />);
    await arrive();
    await userEvent.click(screen.getByRole('button', { name: 'Change server' }));

    expect(heard).toHaveBeenCalledOnce();

    document.removeEventListener('valence:change-server', heard);
    delete document.documentElement.dataset['valenceDesktop'];
  });

  it('offers nothing of the sort in a browser, which is already where it was opened', async () => {
    renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} />);
    await arrive();

    expect(screen.queryByRole('button', { name: 'Change server' })).toBeNull();
  });
});

describe('choosing a theme before signing in', () => {
  it('offers the choice on the way in, where somebody first sees the colours', async () => {
    renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} />);
    await arrive();

    expect(screen.getByRole('group', { name: 'Theme' })).toBeInTheDocument();
  });

  it('takes the theme somebody picks without making them sign in first', async () => {
    const actor = userEvent.setup({ delay: null, advanceTimers: vi.advanceTimersByTime });
    renderInAnAddress(<ProfileGate onSignedIn={vi.fn()} />);
    await arrive();

    await actor.click(screen.getByRole('button', { name: 'Light' }));

    expect(chosenTheme()).toBe('light');
  });
});
