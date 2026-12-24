import { describe, expect, it } from 'vitest';
import { accountGroups } from './accountGroups';
import { PLUGIN_PAGE_ICONS } from './PLUGIN_PAGE_ICONS';
import { PLUGIN_PAGE_ACTIVE_ICONS } from './PLUGIN_PAGE_ACTIVE_ICONS';
import type { PluginAccountPage } from './AccountArea.types';

const TRACKING: PluginAccountPage = {
  id: 'plugin.anilist.tracking',
  label: 'Anime tracking',
  pluginId: 'anilist',
  pluginName: 'AniList',
  pageId: 'tracking',
  icon: 'tv',
};

const NONE_WAITING = { downloads: 0, requests: 0, unread: 0 };

/**
 * The groups for an owner in a browser with no plugin pages, unless the test says otherwise.
 *
 * @param asked - Whatever this test needs to be different.
 * @returns Each group's label and the ids of its pages.
 */
const groupsFor = (asked: Partial<Parameters<typeof accountGroups>[0]> = {}) =>
  accountGroups({
    isOwner: true,
    isDemo: false,
    showsDiscord: false,
    isOnTheDesktop: false,
    listsDownloads: false,
    mayRequest: false,
    pluginPages: [],
    counts: NONE_WAITING,
    ...asked,
  }).map((group) => ({ label: group.label, ids: group.items.map((item) => item.value) }));

describe('accountGroups', () => {
  it('lists the profile on its own, then preferences, the account, and watching and sharing', () => {
    expect(groupsFor()).toEqual([
      { label: undefined, ids: ['profile', 'inbox'] },
      { label: 'Preferences', ids: ['appearance', 'watching', 'home'] },
      { label: 'Sign-in and devices', ids: ['profiles', 'security', 'devices'] },
      { label: 'Watching and sharing', ids: ['history', 'hidden', 'links'] },
    ]);
  });

  it('keeps a profile the owner keeps from its settings to what it watched and was sent', () => {
    expect(
      groupsFor({
        isOwner: false,
        mayChangeSettings: false,
        showsDiscord: true,
        isOnTheDesktop: true,
      }),
    ).toEqual([
      { label: undefined, ids: ['inbox'] },
      { label: 'Watching and sharing', ids: ['history', 'links'] },
    ]);
  });

  it('keeps a profile the owner keeps from its settings from what plugins connect, too', () => {
    const page = {
      id: 'plugin:trakt:sync',
      label: 'Trakt',
      pluginId: 'trakt',
      pluginName: 'Trakt',
      pageId: 'sync',
      icon: null,
    };

    expect(groupsFor({ pluginPages: [page] }).at(-1)).toEqual({
      label: 'Plugins',
      ids: ['plugin:trakt:sync'],
    });
    expect(
      groupsFor({ pluginPages: [page], mayChangeSettings: false }).some(
        (group) => group.label === 'Plugins',
      ),
    ).toBe(false);
  });

  it('names each page and gives it an icon and a lit twin', () => {
    const [profile] = accountGroups({
      isOwner: true,
      isDemo: false,
      showsDiscord: false,
      isOnTheDesktop: false,
      listsDownloads: false,
      mayRequest: false,
      pluginPages: [],
      counts: NONE_WAITING,
    }).flatMap((group) => group.items);

    expect(profile?.label).toBe('Profile');
    expect(profile?.icon).toBeDefined();
    expect(profile?.activeIcon).toBeDefined();
  });

  it('drops the account group for anybody but the owner', () => {
    expect(groupsFor({ isOwner: false }).map((group) => group.label)).not.toContain(
      'Sign-in and devices',
    );
  });

  it('keeps only the sign-in for the owner of a shared demo account', () => {
    expect(groupsFor({ isDemo: true }).at(2)).toEqual({
      label: 'Sign-in and devices',
      ids: ['security'],
    });
  });

  it('lists this computer’s notifications only in the desktop app', () => {
    expect(groupsFor({ isOnTheDesktop: true }).at(1)?.ids).toEqual([
      'appearance',
      'watching',
      'home',
      'notifications',
    ]);
  });

  it('lists Discord only where it can be shown', () => {
    expect(groupsFor({ showsDiscord: true }).at(1)?.ids).toEqual([
      'appearance',
      'watching',
      'home',
      'discord',
    ]);
  });

  it('lists the pages plugins add in a group of their own, by their own names', () => {
    const plugins = accountGroups({
      isOwner: true,
      isDemo: false,
      showsDiscord: false,
      isOnTheDesktop: false,
      listsDownloads: false,
      mayRequest: false,
      pluginPages: [TRACKING],
      counts: NONE_WAITING,
    }).at(-1);

    expect(plugins?.label).toBe('Plugins');
    expect(plugins?.items).toEqual([
      expect.objectContaining({ value: 'plugin.anilist.tracking', label: 'Anime tracking' }),
    ]);
  });

  it('draws a plugin page with the icon it asked for, and a gear where it asked for none', () => {
    const [named, plain] =
      accountGroups({
        isOwner: true,
        isDemo: false,
        showsDiscord: false,
        isOnTheDesktop: false,
        listsDownloads: false,
        mayRequest: false,
        pluginPages: [TRACKING, { ...TRACKING, id: 'plugin.anilist.plain', icon: null }],
        counts: NONE_WAITING,
      }).at(-1)?.items ?? [];

    expect(named?.icon).toBe(PLUGIN_PAGE_ICONS.Monitor);
    expect(named?.activeIcon).toBe(PLUGIN_PAGE_ACTIVE_ICONS.Monitor);
    expect(plain?.icon).toBe(PLUGIN_PAGE_ICONS.Settings);
    expect(plain?.activeIcon).toBe(PLUGIN_PAGE_ACTIVE_ICONS.Settings);
  });

  it('lists downloads where asked to and requests where they may be made, after the profile', () => {
    expect(groupsFor({ listsDownloads: true, mayRequest: true }).at(0)?.ids).toEqual([
      'profile',
      'downloads',
      'requests',
      'inbox',
    ]);
  });

  it('counts what is waiting beside each', () => {
    const [first] = accountGroups({
      isOwner: true,
      isDemo: false,
      showsDiscord: false,
      isOnTheDesktop: true,
      listsDownloads: true,
      mayRequest: true,
      pluginPages: [],
      counts: { downloads: 2, requests: 11, unread: 38 },
    });

    expect(first?.items.map((item) => item.count)).toEqual([undefined, 2, 11, 38]);
  });

  it('drops a group with no page in it', () => {
    expect(groupsFor({ isOwner: false }).map((group) => group.label)).toEqual([
      undefined,
      'Preferences',
      'Watching and sharing',
    ]);
  });
});
