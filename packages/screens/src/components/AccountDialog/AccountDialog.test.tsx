import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAShell } from '@ValenceScreens/testing/renderInAShell';
import { signOut } from '@ValenceClient/session/auth';
import { notify } from '@ValenceUI/notify';
import { somePluginContributions } from '@ValenceClient/testing/somePluginContributions';
import { installATestClient } from '@ValenceScreens/testing/installATestClient';
import { chooseTheLayout } from '@ValenceClient/platform/chooseTheLayout';
import { Button } from '@ValenceUI/Button';
import { AccountDialog } from './AccountDialog';
import type { AccountAreaProps } from '@ValenceScreens/components/AccountArea/AccountArea.types';
import type * as Auth from '@ValenceClient/session/auth';
import type * as Notify from '@ValenceUI/notify';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import { DEFAULT_DISCORD_PRESENCE } from '@ValenceContracts/schemas/DiscordPresence';
import { PLUS_JAKARTA_SANS_AS_STORED } from '@ValenceContracts/schemas/LetterFont';

vi.mock('@ValenceClient/platform/chooseTheLayout', () => ({ chooseTheLayout: vi.fn() }));

const serverHas = vi.hoisted(() => vi.fn<() => boolean | null>());

vi.mock('@ValenceClient/about/useServerHas', () => ({ useServerHas: serverHas }));

vi.mock('@ValenceScreens/components/AccountArea/AccountArea', () => ({
  AccountArea: ({ onDraft }: Pick<AccountAreaProps, 'onDraft'>) => (
    <>
      <p>The panels</p>
      <Button
        onClick={() => {
          onDraft({ showsDesktopNotices: true });
        }}
      >
        Turn on desktop notifications
      </Button>
    </>
  ),
}));

const mayAdminister = vi.hoisted(() => vi.fn<() => boolean>());
const isDemo = vi.hoisted(() => vi.fn<() => boolean>());

vi.mock('@ValenceClient/session/useWhatIMayDo', () => ({
  useWhatIMayDo: () => ({ may: () => false, mayAdminister: mayAdminister(), isDemo: isDemo() }),
}));

vi.mock('@ValenceClient/session/auth', async (importOriginal) => ({
  ...(await importOriginal<typeof Auth>()),
  signOut: vi.fn(),
}));

vi.mock('@ValenceUI/notify', async (importOriginal) => {
  const original = await importOriginal<typeof Notify>();

  return { ...original, notify: { ...original.notify, failed: vi.fn(), say: vi.fn() } };
});

const withdrawn = vi.hoisted(() => {
  const heard: {
    pluginId: string | null;
    tell: (change: { pluginId: string; change: 'disabled' | 'removed' }) => void;
  } = { pluginId: null, tell: () => undefined };

  return heard;
});

vi.mock('@ValenceClient/plugins/usePluginWithdrawn', () => ({
  usePluginWithdrawn: (
    pluginId: string | null,
    onWithdrawn: (change: { pluginId: string; change: 'disabled' | 'removed' }) => void,
  ) => {
    withdrawn.pluginId = pluginId;
    withdrawn.tell = onWithdrawn;
  },
}));

const ended = vi.mocked(signOut);

const PROFILE: ViewerProfile = {
  id: '00000000-0000-4000-8000-000000000002',
  name: 'Marques',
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
};

const fetchMock = vi.fn();

/**
 * Draws the dialog open on a panel, or shut.
 *
 * @param panel - Which panel the address names.
 * @returns What the dialog was told.
 */
const draw = (panel: string | null = 'profile') => {
  const told = { onPanel: vi.fn(), onClose: vi.fn() };

  renderInAShell(<AccountDialog panel={panel} {...told} />);

  return told;
};

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockResolvedValue({
    ok: true,
    json: () => Promise.resolve({ profiles: [PROFILE], chosenProfileId: PROFILE.id }),
  });
  vi.stubGlobal('fetch', fetchMock);
  ended.mockReset();
  serverHas.mockReset().mockReturnValue(true);
  mayAdminister.mockReset().mockReturnValue(false);
  isDemo.mockReset().mockReturnValue(false);
  vi.mocked(notify.failed).mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('AccountDialog', () => {
  it('is shut when the address names no panel', () => {
    draw(null);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('says whose account it is once, at the head', async () => {
    draw();

    const heading = await screen.findByRole('heading', { name: 'Marques' });

    expect(heading).toHaveClass('text-base');
    expect(screen.getByText('operator@valence.test')).toBeInTheDocument();
  });

  it('draws the panels beneath its head', async () => {
    draw();

    expect(await screen.findByText('The panels')).toBeInTheDocument();
  });

  it('signs out when asked', async () => {
    const actor = userEvent.setup();

    ended.mockResolvedValue(true);
    draw();

    await actor.click(await screen.findByRole('button', { name: 'Sign out' }));

    await waitFor(() => {
      expect(ended).toHaveBeenCalledOnce();
    });
    expect(notify.failed).not.toHaveBeenCalled();
  });

  it('says so when the server would not end the session', async () => {
    const actor = userEvent.setup();

    ended.mockResolvedValue(false);
    draw();

    await actor.click(await screen.findByRole('button', { name: 'Sign out' }));

    await waitFor(() => {
      expect(notify.failed).toHaveBeenCalledOnce();
    });
  });

  it('closes when the close button is pressed', async () => {
    const actor = userEvent.setup();
    const told = draw();

    await actor.click(await screen.findByRole('button', { name: 'Close' }));

    expect(told.onClose).toHaveBeenCalled();
  });

  it('marks the account of somebody who may administer the server', async () => {
    mayAdminister.mockReturnValue(true);

    draw();

    expect(await screen.findByText('Admin')).toBeInTheDocument();
  });

  it('does not mark a viewer as one, nor before the server has said', async () => {
    draw();

    expect(await screen.findByRole('heading', { name: 'Marques' })).toBeInTheDocument();
    expect(screen.queryByText('Admin')).not.toBeInTheDocument();
  });

  it('tells whoever is on a shared demo account that it is one', async () => {
    isDemo.mockReturnValue(true);

    draw();

    expect(await screen.findByText('Shared demo')).toBeInTheDocument();
    expect(
      screen.getByText(
        'This is a shared demo account. Some settings are switched off, and anything you change is reset regularly.',
      ),
    ).toBeInTheDocument();
  });

  it('says nothing of a demo to any other account', async () => {
    draw();

    expect(await screen.findByRole('heading', { name: 'Marques' })).toBeInTheDocument();
    expect(screen.queryByText('Shared demo')).not.toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AccountDialog.displayName).toBe('AccountDialog');
  });
});

describe('what can actually be saved', () => {
  it('offers Save on the profile, which is the one panel holding a draft', async () => {
    draw('profile');

    expect(await screen.findByRole('button', { name: 'Save' })).toBeInTheDocument();
  });

  it('lets turning on this computer’s notices be saved, though they are kept on the computer', async () => {
    draw('profile');

    const save = await screen.findByRole('button', { name: 'Save' });

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith('/api/profiles', expect.anything());
    });

    expect(save).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: 'Turn on desktop notifications' }));

    expect(save).toBeEnabled();
  });

  it('offers Save on Discord too, whose settings are part of the same draft', async () => {
    installATestClient({ thisClientKind: () => 'desktop' });

    draw('discord');

    expect(await screen.findByRole('button', { name: 'Save' })).toBeInTheDocument();
  });

  it('offers the Discord panel only in the desktop app, which is all that can reach Discord', async () => {
    draw('profile');

    await screen.findByText('The panels');

    expect(screen.queryByRole('tab', { name: 'Discord' })).not.toBeInTheDocument();
  });

  it('offers it in the desktop app', async () => {
    installATestClient({ thisClientKind: () => 'desktop' });

    draw('profile');

    expect(await screen.findByRole('tab', { name: 'Discord' })).toBeInTheDocument();
  });

  it('offers the home page settings where the server keeps them', async () => {
    draw('profile');

    expect(await screen.findByRole('tab', { name: 'Home' })).toBeInTheDocument();
  });

  it('offers no home page settings where the server cannot keep them', async () => {
    serverHas.mockReturnValue(false);

    draw('profile');

    await screen.findByText('The panels');

    expect(screen.queryByRole('tab', { name: 'Home' })).not.toBeInTheDocument();
  });

  it.each(['devices', 'links', 'history', 'home', 'hidden'])(
    'offers none on %s, where everything acts the moment it is pressed',
    async (panel) => {
      draw(panel);

      await screen.findByRole('heading', { name: 'Marques' });

      expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument();
    },
  );

  it('goes back to the profile, and says why, when the plugin page open is turned off', async () => {
    fetchMock.mockImplementation((url: string) =>
      Promise.resolve({
        ok: true,
        json: () =>
          Promise.resolve(
            url.includes('/api/plugins/contributions')
              ? somePluginContributions()
              : { profiles: [PROFILE], chosenProfileId: PROFILE.id },
          ),
      }),
    );

    const told = draw('plugin.anilist.tracking');

    await waitFor(() => {
      expect(withdrawn.pluginId).toBe('anilist');
    });

    withdrawn.tell({ pluginId: 'anilist', change: 'disabled' });

    expect(told.onPanel).toHaveBeenCalledWith('profile');
    expect(notify.say).toHaveBeenCalledWith('AniList was turned off by an administrator.');
  });

  it('listens for no plugin while one of Valence’s own panels is open', () => {
    draw('security');

    expect(withdrawn.pluginId).toBeNull();
  });
});

describe('the way back to the TV layout', () => {
  it('is offered in a television’s browser, and switches to it', async () => {
    const actor = userEvent.setup();

    vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue(
      'Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36 Chrome/87.0.4280.88',
    );
    draw();

    await actor.click(await screen.findByRole('button', { name: 'Use the TV layout' }));

    expect(chooseTheLayout).toHaveBeenCalledWith('tv', document);
  });

  it('is not offered in any other browser', async () => {
    draw();

    await screen.findByRole('button', { name: 'Sign out' });

    expect(screen.queryByRole('button', { name: 'Use the TV layout' })).not.toBeInTheDocument();
  });
});

describe('what only the owner may change', () => {
  it('offers the owner the profiles, the sign-in and the devices', async () => {
    draw('profile');

    expect(await screen.findByRole('tab', { name: 'Profiles' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Security' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Devices' })).toBeInTheDocument();
  });

  it('keeps them from anybody else on the account, who still has their own profile', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          profiles: [{ ...PROFILE, isOwner: false }],
          chosenProfileId: PROFILE.id,
        }),
    });

    draw('profile');

    expect(await screen.findByRole('tab', { name: 'Profile' })).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Profiles' })).not.toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Security' })).not.toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Devices' })).not.toBeInTheDocument();
  });

  it('shows nothing in their place, rather than the profile, until it knows who is watching', () => {
    fetchMock.mockReturnValue(new Promise(() => {}));

    draw('security');

    expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Name')).not.toBeInTheDocument();
  });

  it('keeps the profiles of a shared demo account from whoever is using it', async () => {
    isDemo.mockReturnValue(true);

    draw('profile');

    expect(await screen.findByRole('tab', { name: 'Security' })).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Profiles' })).not.toBeInTheDocument();
  });
});
