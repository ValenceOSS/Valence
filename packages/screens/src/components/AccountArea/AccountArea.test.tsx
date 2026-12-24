import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { AccountArea } from './AccountArea';
import { aViewerProfile } from '@ValenceClient/testing/aViewerProfile';
import { fetchProfileList } from '@ValenceClient/profiles/fetchProfileList';
import type { SessionUser } from '@ValenceContracts/schemas/Session';
import type { PluginAccountPage } from './AccountArea.types';
import type { IdentityRowsProps } from '@ValenceScreens/components/IdentityRows/IdentityRows.types';
import type { LanguageRowProps } from '@ValenceScreens/components/LanguageRow/LanguageRow.types';
import type { PluginSurfaceViewProps } from '@ValenceScreens/components/PluginSurfaceView/PluginSurfaceView.types';

vi.mock('@ValenceClient/profiles/fetchProfileList', () => ({ fetchProfileList: vi.fn() }));

vi.mock('@ValenceScreens/components/IdentityRows/IdentityRows', () => ({
  IdentityRows: ({ onKept }: IdentityRowsProps) => (
    <Button
      onClick={() => {
        onKept?.();
      }}
    >
      The name and the face
    </Button>
  ),
}));

vi.mock('@ValenceScreens/components/AccountArea/components/ProfileNumbers/ProfileNumbers', () => ({
  ProfileNumbers: () => <p>The last year in figures</p>,
}));

vi.mock('@ValenceScreens/components/AccountArea/components/ProfileLockRow/ProfileLockRow', () => ({
  ProfileLockRow: () => <p>The profile’s PIN</p>,
}));

vi.mock('@ValenceScreens/components/AccountArea/components/SignInRows/SignInRows', () => ({
  SignInRows: () => <p>The username and email</p>,
}));

vi.mock('@ValenceScreens/components/LanguageRow/LanguageRow', () => ({
  LanguageRow: ({ onKept }: LanguageRowProps) => (
    <Button
      onClick={() => {
        onKept?.();
      }}
    >
      The language
    </Button>
  ),
}));

vi.mock('@ValenceScreens/components/DeviceLookRows/DeviceLookRows', () => ({
  DeviceLookRows: () => <p>How this device looks</p>,
}));

vi.mock(
  '@ValenceScreens/components/AccountArea/components/WhileWatchingRows/WhileWatchingRows',
  () => ({ WhileWatchingRows: () => <p>What happens while watching</p> }),
);

vi.mock(
  '@ValenceScreens/components/AccountArea/components/DevicePlaybackRows/DevicePlaybackRows',
  () => ({ DevicePlaybackRows: () => <p>How this device plays</p> }),
);

vi.mock(
  '@ValenceScreens/components/AccountArea/components/DesktopNoticesRow/DesktopNoticesRow',
  () => ({ DesktopNoticesRow: () => <p>This computer’s notices</p> }),
);

vi.mock('@ValenceScreens/components/AccountArea/components/HomeSettings/HomeSettings', () => ({
  HomeSettings: () => <p>The home page’s rows</p>,
}));

vi.mock('@ValenceScreens/components/DiscordSettings/DiscordSettings', () => ({
  DiscordSettings: () => <p>How Discord shows it</p>,
}));

vi.mock('@ValenceScreens/components/HouseholdProfiles/HouseholdProfiles', () => ({
  HouseholdProfiles: () => <p>The account’s profiles</p>,
}));

vi.mock('@ValenceScreens/components/DeviceList/DeviceList', () => ({
  DeviceList: () => <p>The signed-in devices</p>,
}));

vi.mock('@ValenceScreens/components/AccountArea/components/SharePanel/SharePanel', () => ({
  SharePanel: () => <p>The links shared</p>,
}));

vi.mock('@ValenceScreens/components/HistoryPanel/HistoryPanel', () => ({
  HistoryPanel: () => <p>What was watched</p>,
}));

vi.mock('@ValenceScreens/components/AccountArea/components/HiddenPanel/HiddenPanel', () => ({
  HiddenPanel: () => <p>What was hidden</p>,
}));

vi.mock('@ValenceScreens/components/PluginSurfaceView/PluginSurfaceView', () => ({
  PluginSurfaceView: ({ place }: PluginSurfaceViewProps) => (
    <p>{place.kind === 'page' ? `The ${place.pageId} page of ${place.pluginId}` : null}</p>
  ),
}));

const isDemo = vi.hoisted(() => vi.fn<() => boolean>());

vi.mock('@ValenceClient/session/useWhatIMayDo', () => ({
  useWhatIMayDo: () => ({
    may: () => false,
    mayAdminister: false,
    isDemo: isDemo(),
    isLoading: false,
  }),
}));

const USER: SessionUser = {
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Marques',
  email: 'marques@valence.local',
  emailVerified: true,
  role: 'admin',
  twoFactorEnabled: false,
};

const TRACKING: PluginAccountPage = {
  id: 'plugin.anilist.tracking',
  label: 'Anime tracking',
  pluginId: 'anilist',
  pluginName: 'AniList',
  pageId: 'tracking',
  icon: 'tv',
};

const fetchMock = vi.fn();

/**
 * Draws one page of the account, standing in for the dialog that chooses which.
 *
 * @param panel - The page to show.
 * @param more - What else the dialog would pass.
 * @returns What was rendered.
 */
const drawOn = (
  panel: string,
  more: {
    onChanged?: () => void;
    pluginPages?: PluginAccountPage[];
    appPlugins?: { pluginId: string; pluginName: string }[];
  } = {},
) =>
  renderInAnAddress(
    <AccountArea
      user={USER}
      panel={panel}
      onChanged={more.onChanged ?? vi.fn()}
      pluginPages={more.pluginPages ?? []}
      appPlugins={more.appPlugins ?? []}
    />,
  );

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockResolvedValue({ ok: true, json: () => Promise.resolve({}) });
  vi.stubGlobal('fetch', fetchMock);
  isDemo.mockReset().mockReturnValue(false);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('AccountArea', () => {
  it('draws the name and the face on the profile page', () => {
    drawOn('profile');

    expect(screen.getByRole('button', { name: 'The name and the face' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'The language' })).not.toBeInTheDocument();
  });

  it('draws the last year, the PIN and the sign-in details on the profile page', () => {
    drawOn('profile');

    expect(screen.getByText('The last year in figures')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Signing in', level: 3 })).toBeInTheDocument();
    expect(screen.getByText('The profile’s PIN')).toBeInTheDocument();
    expect(screen.getByText('The username and email')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'About Signing in' })).toBeInTheDocument();
  });

  it('calls the account a child’s profile is on its parent account', async () => {
    const mia = aViewerProfile({ name: 'Mia', isOwner: false, isKids: true });

    vi.mocked(fetchProfileList).mockResolvedValue({ profiles: [mia], chosenProfileId: mia.id });
    drawOn('profile');

    expect(await screen.findByText('Parent account')).toBeInTheDocument();
    expect(screen.getByText(USER.name)).toBeInTheDocument();
  });

  it('says whose account a profile is on, in place of how the account signs in, for anyone but the owner', async () => {
    const sam = aViewerProfile({ name: 'Sam', isOwner: false });

    vi.mocked(fetchProfileList).mockResolvedValue({ profiles: [sam], chosenProfileId: sam.id });
    drawOn('profile');

    expect(await screen.findByText(USER.name)).toBeInTheDocument();
    expect(screen.queryByText('Parent account')).not.toBeInTheDocument();
    expect(screen.getByText(USER.name)).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Signing in', level: 3 })).not.toBeInTheDocument();
    expect(screen.queryByText('The username and email')).not.toBeInTheDocument();
  });

  it('leaves the PIN off the profile page of the shared demo', () => {
    isDemo.mockReturnValue(true);

    drawOn('profile');

    expect(screen.queryByText('The profile’s PIN')).not.toBeInTheDocument();
    expect(screen.getByText('The username and email')).toBeInTheDocument();
  });

  it('tells the dialog when the profile was changed', async () => {
    const onChanged = vi.fn();

    drawOn('profile', { onChanged });

    await userEvent.click(screen.getByRole('button', { name: 'The name and the face' }));

    expect(onChanged).toHaveBeenCalledOnce();
  });

  it('draws the language and how this device looks on the appearance page', async () => {
    const onChanged = vi.fn();

    drawOn('appearance', { onChanged });

    expect(screen.getByText('How this device looks')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'On this device', level: 3 })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'The language' }));

    expect(onChanged).toHaveBeenCalledOnce();
  });

  it('draws what happens while watching and how this device plays on the watching page', () => {
    drawOn('watching');

    expect(screen.getByText('What happens while watching')).toBeInTheDocument();
    expect(screen.getByText('How this device plays')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'On this device', level: 3 })).toBeInTheDocument();
  });

  it.each([
    ['home', 'The home page’s rows'],
    ['notifications', 'This computer’s notices'],
    ['discord', 'How Discord shows it'],
    ['history', 'What was watched'],
    ['hidden', 'What was hidden'],
    ['links', 'The links shared'],
    ['profiles', 'The account’s profiles'],
    ['devices', 'The signed-in devices'],
  ])('draws the %s page', (panel, says) => {
    drawOn(panel);

    expect(screen.getByText(says)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'The name and the face' })).not.toBeInTheDocument();
  });

  it('draws the sign-in and the API keys on the security page', () => {
    drawOn('security');

    expect(screen.getByText('Two-factor authentication')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'API keys', level: 3 })).toBeInTheDocument();
  });

  it('leaves the sign-in off the security page of a shared demo account', () => {
    isDemo.mockReturnValue(true);

    drawOn('security');

    expect(screen.queryByText('Two-factor authentication')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'API keys', level: 3 })).toBeInTheDocument();
  });

  it('gives app passwords a card of their own only where a plugin takes them', () => {
    const without = drawOn('security');

    expect(
      screen.queryByRole('heading', { name: 'App passwords', level: 3 }),
    ).not.toBeInTheDocument();

    without.unmount();

    drawOn('security', { appPlugins: [{ pluginId: 'music', pluginName: 'Music apps' }] });

    expect(screen.getByRole('heading', { name: 'App passwords', level: 3 })).toBeInTheDocument();
  });

  it('draws a page a plugin adds', () => {
    drawOn('plugin.anilist.tracking', { pluginPages: [TRACKING] });

    expect(screen.getByText('The tracking page of anilist')).toBeInTheDocument();
  });

  it('draws nothing for a page it does not know', () => {
    drawOn('plugin.gone.away', { pluginPages: [TRACKING] });

    expect(screen.queryByText('The tracking page of anilist')).not.toBeInTheDocument();
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AccountArea.displayName).toBe('AccountArea');
  });
});
