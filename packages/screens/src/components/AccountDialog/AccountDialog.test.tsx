import { useState } from 'react';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAShell } from '@ValenceScreens/testing/renderInAShell';
import { signOut } from '@ValenceClient/session/auth';
import { notify } from '@ValenceUI/notify';
import { somePluginContributions } from '@ValenceClient/testing/somePluginContributions';
import { installATestClient } from '@ValenceScreens/testing/installATestClient';
import { chooseTheLayout } from '@ValenceClient/platform/chooseTheLayout';
import { aViewerProfile } from '@ValenceClient/testing/aViewerProfile';
import { AccountDialog } from './AccountDialog';
import type { AccountAreaProps } from '@ValenceScreens/components/AccountArea/AccountArea.types';
import type { AccountHeadProps } from '@ValenceScreens/components/AccountDialog/components/AccountHead/AccountHead.types';
import type * as Auth from '@ValenceClient/session/auth';
import type * as Notify from '@ValenceUI/notify';

vi.mock('@ValenceClient/platform/chooseTheLayout', () => ({ chooseTheLayout: vi.fn() }));

const hasRoomForTwo = vi.hoisted(() => vi.fn<(query: string) => boolean>());

vi.mock('@ValenceUI/useMatchesMedia', () => ({ useMatchesMedia: hasRoomForTwo }));

vi.mock('@ValenceScreens/components/AccountArea/AccountArea', () => ({
  AccountArea: ({ panel }: Pick<AccountAreaProps, 'panel'>) => <p>{`The ${panel} page`}</p>,
}));

vi.mock('@ValenceScreens/components/AccountDialog/components/AccountHead/AccountHead', () => ({
  AccountHead: ({ marks }: Pick<AccountHeadProps, 'marks'>) => <div>{marks}</div>,
}));

const mayAdminister = vi.hoisted(() => vi.fn<() => boolean>());
const isDemo = vi.hoisted(() => vi.fn<() => boolean>());

vi.mock('@ValenceClient/session/useWhatIMayDo', () => ({
  useWhatIMayDo: () => ({
    may: () => false,
    mayAdminister: mayAdminister(),
    isDemo: isDemo(),
    isLoading: false,
  }),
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

const PROFILE = aViewerProfile({ id: '00000000-0000-4000-8000-000000000002', name: 'Marques' });

const fetchMock = vi.fn();

/**
 * Answers every request with the account's one profile, or with what plugins add where they are asked.
 *
 * @param profile - The profile watching.
 */
const answerWith = (profile = PROFILE) => {
  fetchMock.mockImplementation((url: string) =>
    Promise.resolve({
      ok: true,
      json: () =>
        Promise.resolve(
          url.includes('/api/plugins/contributions')
            ? somePluginContributions()
            : url.includes('/api/notifications')
              ? { notifications: [], unread: 3 }
              : { profiles: [profile], chosenProfileId: profile.id },
        ),
    }),
  );
};

/**
 * Draws the dialog open on a page, or shut.
 *
 * @param panel - Which page the address names.
 * @returns What the dialog was told.
 */
const draw = (panel: string | null = 'profile') => {
  const told = { onPanel: vi.fn(), onClose: vi.fn() };

  renderInAShell(<AccountDialog panel={panel} {...told} />);

  return told;
};

/**
 * The dialog with the address it moves between kept, as the shell keeps it.
 */
const Kept = ({ opensOn }: { opensOn: string }) => {
  const [panel, setPanel] = useState<string | null>(opensOn);

  return <AccountDialog panel={panel} onPanel={setPanel} onClose={() => undefined} />;
};

/**
 * The list of pages down the side of the dialog.
 *
 * @returns The list.
 */
const theList = () => screen.getByRole('navigation', { name: 'What to change' });

beforeEach(() => {
  fetchMock.mockReset();
  answerWith();
  vi.stubGlobal('fetch', fetchMock);
  ended.mockReset();
  hasRoomForTwo.mockReset().mockReturnValue(true);
  mayAdminister.mockReset().mockReturnValue(false);
  isDemo.mockReset().mockReturnValue(false);
  vi.mocked(notify.failed).mockReset();
  vi.mocked(notify.say).mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('AccountDialog', () => {
  it('is shut when the address names no page', () => {
    draw(null);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('lists every page of the account in its groups', async () => {
    draw();

    const list = await screen.findByRole('navigation', { name: 'What to change' });

    for (const page of [
      'Profile',
      'Appearance',
      'Playback',
      'Home page',
      'History',
      'Hidden',
      'Share links',
    ]) {
      expect(within(list).getByRole('button', { name: page })).toBeInTheDocument();
    }

    expect(within(list).getByText('Preferences')).toBeInTheDocument();
    expect(within(list).getByText('Watching and sharing')).toBeInTheDocument();
  });

  it('moves to a page when its row is chosen', async () => {
    const actor = userEvent.setup();
    const told = draw();

    await actor.click(await screen.findByRole('button', { name: 'Appearance' }));

    expect(told.onPanel).toHaveBeenCalledWith('appearance');
  });

  it('heads the page beside the list with its name and marks its row', async () => {
    draw('appearance');

    expect(
      await screen.findByRole('heading', { name: 'Appearance', level: 2 }),
    ).toBeInTheDocument();
    expect(screen.getByText('The appearance page')).toBeInTheDocument();
    expect(within(theList()).getByRole('button', { name: 'Appearance' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('shows the profile where the address names a page this account is not offered', async () => {
    draw('discord');

    expect(await screen.findByRole('heading', { name: 'Profile', level: 2 })).toBeInTheDocument();
    expect(screen.getByText('The profile page')).toBeInTheDocument();
  });

  it('offers no button to save, since every setting is kept the moment it is changed', async () => {
    draw('profile');

    await screen.findByText('The profile page');

    expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument();
  });

  it('signs out when asked', async () => {
    const actor = userEvent.setup();

    ended.mockResolvedValue(true);
    draw();

    await actor.click(await screen.findByRole('button', { name: /Sign out/ }));

    await waitFor(() => {
      expect(ended).toHaveBeenCalledOnce();
    });
    expect(notify.failed).not.toHaveBeenCalled();
  });

  it('says so when the server would not end the session', async () => {
    const actor = userEvent.setup();

    ended.mockResolvedValue(false);
    draw();

    await actor.click(await screen.findByRole('button', { name: /Sign out/ }));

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

  it('does not mark a viewer as one', async () => {
    draw();

    await screen.findByText('The profile page');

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

    await screen.findByText('The profile page');

    expect(screen.queryByText('Shared demo')).not.toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AccountDialog.displayName).toBe('AccountDialog');
  });
});

describe('what each client and server offers', () => {
  it('lists Discord and this computer’s notifications only in the desktop app', async () => {
    draw();

    await screen.findByText('The profile page');

    expect(within(theList()).queryByRole('button', { name: 'Discord' })).not.toBeInTheDocument();
    expect(
      within(theList()).queryByRole('button', { name: 'Notifications' }),
    ).not.toBeInTheDocument();
  });

  it('lists them in the desktop app', async () => {
    installATestClient({ thisClientKind: () => 'desktop' });

    draw();

    expect(await screen.findByRole('button', { name: 'Discord' })).toBeInTheDocument();
    expect(
      within(theList()).getByRole('button', { name: 'Desktop notifications' }),
    ).toBeInTheDocument();
  });

  it('lists downloads in the desktop app', async () => {
    installATestClient({ thisClientKind: () => 'desktop' });

    draw();

    expect(await within(theList()).findByRole('button', { name: 'Downloads' })).toBeInTheDocument();
  });

  it('lists downloads in a browser only while the navigation bar has them open', async () => {
    draw('downloads');

    expect(await within(theList()).findByRole('button', { name: 'Downloads' })).toBeInTheDocument();
  });

  it('keeps downloads from a child’s profile, even in the desktop app or by address', async () => {
    installATestClient({ thisClientKind: () => 'desktop' });
    answerWith({ ...PROFILE, isKids: true });

    draw('downloads');

    expect(await screen.findByText('The profile page')).toBeInTheDocument();
    expect(within(theList()).queryByRole('button', { name: 'Downloads' })).not.toBeInTheDocument();
  });

  it('keeps downloads from a browser otherwise', async () => {
    draw();

    await screen.findByText('The profile page');

    expect(within(theList()).queryByRole('button', { name: 'Downloads' })).not.toBeInTheDocument();
  });

  it('lists notifications straight after the profile, with how many are unread', async () => {
    draw();

    expect(
      await within(theList()).findByRole('button', { name: /^Notifications.*3/u }),
    ).toBeInTheDocument();
  });

  it('lists the pages plugins add under their own group', async () => {
    draw();

    expect(await screen.findByRole('button', { name: 'Anime tracking' })).toBeInTheDocument();
    expect(within(theList()).getByText('Plugins')).toBeInTheDocument();
  });

  it('says under a plugin’s page heading which plugin it is from', async () => {
    draw('plugin.anilist.tracking');

    expect(await screen.findByText('From AniList')).toBeInTheDocument();
  });

  it('goes back to the profile, and says why, when the plugin page open is turned off', async () => {
    const told = draw('plugin.anilist.tracking');

    await waitFor(() => {
      expect(withdrawn.pluginId).toBe('anilist');
    });

    withdrawn.tell({ pluginId: 'anilist', change: 'disabled' });

    expect(told.onPanel).toHaveBeenCalledWith('profile');
    expect(notify.say).toHaveBeenCalledWith('AniList was turned off by an administrator.');
  });

  it('listens for no plugin while one of Valence’s own pages is open', () => {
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

    await screen.findByRole('button', { name: /Sign out/ });

    expect(screen.queryByRole('button', { name: 'Use the TV layout' })).not.toBeInTheDocument();
  });
});

describe('what only the owner may change', () => {
  it('lists the profiles, the sign-in and the devices for the owner', async () => {
    draw();

    expect(await screen.findByRole('button', { name: 'Profiles' })).toBeInTheDocument();
    expect(within(theList()).getByRole('button', { name: 'Security' })).toBeInTheDocument();
    expect(within(theList()).getByRole('button', { name: 'Devices' })).toBeInTheDocument();
    expect(within(theList()).getByText('Sign-in and devices')).toBeInTheDocument();
  });

  it('keeps them, and their group, from anybody else on the account', async () => {
    answerWith({ ...PROFILE, isOwner: false });

    draw('security');

    expect(await screen.findByText('The profile page')).toBeInTheDocument();

    expect(within(theList()).getByRole('button', { name: 'Profile' })).toBeInTheDocument();
    expect(within(theList()).queryByRole('button', { name: 'Profiles' })).not.toBeInTheDocument();
    expect(within(theList()).queryByRole('button', { name: 'Security' })).not.toBeInTheDocument();
    expect(within(theList()).queryByRole('button', { name: 'Devices' })).not.toBeInTheDocument();
    expect(within(theList()).queryByText('Sign-in and devices')).not.toBeInTheDocument();
  });

  it('shows nothing in their place, rather than the profile, until it knows who is watching', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));

    draw('security');

    await screen.findByRole('heading', { level: 2 });

    expect(screen.queryByText('The profile page')).not.toBeInTheDocument();
    expect(screen.queryByText('The security page')).not.toBeInTheDocument();
  });

  it('keeps the profiles and devices of a shared demo account from whoever is using it', async () => {
    isDemo.mockReturnValue(true);

    draw();

    expect(await screen.findByRole('button', { name: 'Security' })).toBeInTheDocument();
    expect(within(theList()).queryByRole('button', { name: 'Profiles' })).not.toBeInTheDocument();
    expect(within(theList()).queryByRole('button', { name: 'Devices' })).not.toBeInTheDocument();
  });
});

describe('in a window too narrow for the list and a page together', () => {
  beforeEach(() => {
    hasRoomForTwo.mockReturnValue(false);
  });

  it('shows the list first when opened on the profile', async () => {
    renderInAShell(<Kept opensOn="profile" />);

    expect(await screen.findByRole('button', { name: 'Appearance' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument();
    expect(screen.queryByText('The profile page')).not.toBeInTheDocument();
  });

  it('shows a chosen page in place of the list, and goes back to the list from it', async () => {
    const actor = userEvent.setup();

    renderInAShell(<Kept opensOn="profile" />);

    await actor.click(await screen.findByRole('button', { name: 'Appearance' }));

    expect(
      await screen.findByRole('heading', { name: 'Appearance', level: 2 }),
    ).toBeInTheDocument();
    expect(screen.getByText('The appearance page')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'What to change' })).not.toBeInTheDocument();

    await actor.click(screen.getByRole('button', { name: 'Back' }));

    expect(theList()).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument();
  });

  it('opens straight onto any other page the address names, with a way back to the list', async () => {
    const actor = userEvent.setup();

    renderInAShell(<Kept opensOn="history" />);

    expect(await screen.findByRole('heading', { name: 'History', level: 2 })).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'What to change' })).not.toBeInTheDocument();

    await actor.click(screen.getByRole('button', { name: 'Back' }));

    expect(within(theList()).getByRole('button', { name: 'History' })).toBeInTheDocument();
  });

  it('offers no way back where the list and the page sit side by side', async () => {
    hasRoomForTwo.mockReturnValue(true);

    draw('history');

    await screen.findByRole('heading', { name: 'History', level: 2 });

    expect(screen.queryByRole('button', { name: 'Back' })).not.toBeInTheDocument();
  });
});
