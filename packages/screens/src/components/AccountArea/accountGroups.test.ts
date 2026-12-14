import { describe, expect, it } from 'vitest';
import { accountGroups } from './accountGroups';
import type { PluginAccountPage } from './AccountArea.types';

const TRACKING: PluginAccountPage = {
  id: 'plugin.anilist.tracking',
  label: 'Anime tracking',
  pluginId: 'anilist',
  pluginName: 'AniList',
  pageId: 'tracking',
};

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
    pluginPages: [],
    ...asked,
  }).map((group) => ({ label: group.label, ids: group.items.map((item) => item.id) }));

describe('accountGroups', () => {
  it('lists the profile on its own, then preferences, watching and sharing, and the account', () => {
    expect(groupsFor()).toEqual([
      { label: undefined, ids: ['profile'] },
      { label: 'Preferences', ids: ['appearance', 'watching', 'home'] },
      { label: 'Watching and sharing', ids: ['history', 'hidden', 'links'] },
      { label: 'Sign-in and devices', ids: ['profiles', 'security', 'devices'] },
    ]);
  });

  it('names each page and gives it an icon and a lit twin', () => {
    const [profile] = accountGroups({
      isOwner: true,
      isDemo: false,
      showsDiscord: false,
      isOnTheDesktop: false,
      pluginPages: [],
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
    expect(groupsFor({ isDemo: true }).at(-1)).toEqual({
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
      pluginPages: [TRACKING],
    }).at(-1);

    expect(plugins?.label).toBe('Plugins');
    expect(plugins?.items).toEqual([
      expect.objectContaining({ id: 'plugin.anilist.tracking', label: 'Anime tracking' }),
    ]);
  });

  it('drops a group with no page in it', () => {
    expect(groupsFor({ isOwner: false }).map((group) => group.label)).toEqual([
      undefined,
      'Preferences',
      'Watching and sharing',
    ]);
  });
});
