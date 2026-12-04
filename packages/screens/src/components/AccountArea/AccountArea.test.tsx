import { screen } from '@testing-library/react';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Tabs } from '@ValenceUI/Tabs';
import { installATestClient } from '@ValenceScreens/testing/installATestClient';
import { AccountArea } from './AccountArea';
import type { SessionUser } from '@ValenceContracts/schemas/Session';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import type { PluginAccountPage } from './AccountArea.types';
import { DEFAULT_DISCORD_PRESENCE } from '@ValenceContracts/schemas/DiscordPresence';
import { PLUS_JAKARTA_SANS_AS_STORED } from '@ValenceContracts/schemas/LetterFont';

const USER: SessionUser = {
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Marques',
  email: 'marques@valence.local',
  emailVerified: true,
  role: 'admin',
  twoFactorEnabled: false,
};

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
 * Draws the panels on the tab the caller names, standing in for the dialog that normally holds
 * which one is open.
 *
 * @param panel - The panel to show.
 * @param handlers - What to tell about a change.
 * @returns What was rendered.
 */
const drawOn = (
  panel: string,
  handlers: { onChanged?: () => void } = {},
  pluginPages: PluginAccountPage[] = [],
  appPlugins: { pluginId: string; pluginName: string }[] = [],
) =>
  renderInAnAddress(
    <Tabs value={panel} onValueChange={() => {}}>
      <AccountArea
        user={USER}
        appPlugins={appPlugins}
        panel={panel}
        profile={PROFILE}
        draft={{
          name: PROFILE.name,
          colour: PROFILE.colour,
          avatar: PROFILE.avatar,
          askStillWatchingAfter: PROFILE.askStillWatchingAfter,
          showsWhatIamWatching: PROFILE.showsWhatIamWatching,
          discordPresence: DEFAULT_DISCORD_PRESENCE,
          prefersBestCopy: false,
          showsSeasonalRows: true,
          skipsIntros: false,
          language: null,
          theme: 'system',
          motion: 'system',
          pluginTheme: null,
          playsInTheBrowser: false,
          connections: 3,
          streamingFormat: 'hls',
          showsDesktopNotices: false,
          appIcon: 'system',
          deviceWas: {
            theme: 'system',
            motion: 'system',
            pluginTheme: null,
            playsInTheBrowser: false,
            connections: 3,
            streamingFormat: 'hls',
            showsDesktopNotices: false,
            appIcon: 'system',
          },
          photo: null,
        }}
        onDraft={vi.fn()}
        onChanged={handlers.onChanged ?? vi.fn()}
        pluginPages={pluginPages}
      />
    </Tabs>,
  );

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockResolvedValue({
    ok: true,
    json: () => Promise.resolve({ profiles: [PROFILE] }),
  });

  vi.stubGlobal('fetch', fetchMock);
  Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: vi.fn() });
  Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: vi.fn() });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('AccountArea', () => {
  it('shows how somebody appears on the panel about appearing', () => {
    drawOn('profile');

    expect(screen.getByText('Profile picture')).toBeInTheDocument();
    expect(screen.getByText('Colour')).toBeInTheDocument();
  });

  it('keeps how somebody appears apart from how they get in', () => {
    const { unmount } = drawOn('profile');

    expect(screen.getByText('Profile picture')).toBeInTheDocument();
    expect(screen.queryByText('Two-factor authentication')).not.toBeInTheDocument();

    unmount();

    drawOn('security');

    expect(screen.getByText('Two-factor authentication')).toBeInTheDocument();
    expect(screen.queryByText('Profile picture')).not.toBeInTheDocument();
  });

  it('changes how somebody appears where they stand, rather than in a dialog of its own', () => {
    drawOn('profile');

    expect(screen.getByLabelText('Display name')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Change/ })).not.toBeInTheDocument();
  });

  it('says nothing about saving, since the dialog around it holds the one button that does', () => {
    drawOn('profile');

    expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument();
  });

  it('holds each panel in a card that says what it is', () => {
    const first = drawOn('profile');

    expect(screen.getByRole('heading', { name: 'Profile', level: 3 })).toBeInTheDocument();

    first.unmount();

    const second = drawOn('security');

    expect(screen.getByRole('heading', { name: 'Sign-in', level: 3 })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'API keys', level: 3 })).toBeInTheDocument();

    second.unmount();

    drawOn('history');

    expect(screen.getByRole('heading', { name: 'Watch history', level: 3 })).toBeInTheDocument();
  });

  it('gives app passwords a card of their own only where a plugin takes them', () => {
    const without = drawOn('security');

    expect(
      screen.queryByRole('heading', { name: 'App passwords', level: 3 }),
    ).not.toBeInTheDocument();

    without.unmount();

    drawOn('security', {}, [], [{ pluginId: 'music', pluginName: 'Music apps' }]);

    expect(screen.getByRole('heading', { name: 'App passwords', level: 3 })).toBeInTheDocument();
  });

  it('lists the account’s profiles, for its owner to change, on the panel about profiles', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ profiles: [PROFILE], chosenProfileId: PROFILE.id }),
    });

    drawOn('profiles');

    expect(
      await screen.findByRole('button', { name: `Change ${PROFILE.name}` }),
    ).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Add a profile' })).toBeInTheDocument();
  });

  it('draws the Discord settings on their own panel in the desktop app', () => {
    installATestClient({ thisClientKind: () => 'desktop' });

    drawOn('discord');

    expect(screen.getByText('Show what I’m playing on Discord')).toBeInTheDocument();
  });

  it('draws no Discord panel in a browser, which cannot reach Discord', () => {
    drawOn('discord');

    expect(screen.queryByText('Show what I’m playing on Discord')).not.toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AccountArea.displayName).toBe('AccountArea');
  });

  it('draws a page a plugin adds, from the plugin’s own building blocks', async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({ blocks: [{ type: 'text', text: 'Connect AniList to begin' }] }),
        { status: 200 },
      ),
    );

    drawOn('plugin.anilist.tracking', {}, [
      {
        id: 'plugin.anilist.tracking',
        label: 'Anime tracking',
        pluginId: 'anilist',
        pluginName: 'AniList',
        pageId: 'tracking',
      },
    ]);

    expect(await screen.findByText('Connect AniList to begin')).toBeInTheDocument();
    expect(screen.getByText('From AniList')).toBeInTheDocument();
  });
});
