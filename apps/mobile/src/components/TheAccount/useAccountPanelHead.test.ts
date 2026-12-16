import { renderHook, waitFor } from '@testing-library/react-native';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { fetchPluginContributions } from '@ValenceClient/plugins/fetchPluginContributions';
import { somePluginContributions } from '@ValenceClient/testing/somePluginContributions';
import { fetchProfileList } from '@ValenceClient/profiles/fetchProfileList';
import type { StringKey } from '@ValenceI18n/StringKey';
import { say } from '@ValenceI18n/say';
import { aProfile } from '@ValenceMobile/testing/aProfile';
import { useAccountPanelHead } from './useAccountPanelHead';

jest.mock('@ValenceClient/plugins/fetchPluginContributions', () => ({
  fetchPluginContributions: jest.fn(),
}));

jest.mock('@ValenceClient/profiles/fetchProfileList', () => ({ fetchProfileList: jest.fn() }));

const SAM = aProfile({ id: '00000000-0000-4000-8000-000000000003', name: 'Sam', isOwner: false });

beforeEach(() => {
  installPlatform(aFakePlatform());
  jest.mocked(fetchPluginContributions).mockResolvedValue(somePluginContributions());
  jest
    .mocked(fetchProfileList)
    .mockResolvedValue({ profiles: [aProfile(), SAM], chosenProfileId: aProfile().id });
});

describe('useAccountPanelHead', () => {
  it('names a part of the account, with the line about it', async () => {
    const { result } = await renderHook(() => useAccountPanelHead('security'), {
      wrapper: CacheScope,
    });

    expect(result.current).toEqual({
      title: 'Security',
      detail: 'Password, passkeys and two-factor authentication',
    });
  });

  it('names what shows on the home page, with the line about it', async () => {
    const { result } = await renderHook(() => useAccountPanelHead('home'), { wrapper: CacheScope });

    expect(result.current).toEqual({
      title: 'Home page',
      detail:
        'Choose what shows on your home page. Anything you turn off stays in its library and in search.',
    });
  });

  it('names the parts the profile opens in place', async () => {
    const requests = await renderHook(() => useAccountPanelHead('requests'), {
      wrapper: CacheScope,
    });
    const inbox = await renderHook(() => useAccountPanelHead('inbox'), { wrapper: CacheScope });
    const playback = await renderHook(() => useAccountPanelHead('playback'), {
      wrapper: CacheScope,
    });

    expect(requests.result.current.title).toBe('Requests');
    expect(inbox.result.current.title).toBe('Notifications');
    expect(playback.result.current.title).toBe('Playback');
  });

  it('names how the app looks, with the line about it', async () => {
    const { result } = await renderHook(() => useAccountPanelHead('appearance'), {
      wrapper: CacheScope,
    });

    expect(result.current).toEqual({
      title: 'Appearance',
      detail: 'Language, theme and movement',
    });
  });

  it("names a plugin's page by the name the plugin gave it", async () => {
    const { result } = await renderHook(() => useAccountPanelHead('plugin:anilist:tracking'), {
      wrapper: CacheScope,
    });

    await waitFor(() => {
      expect(result.current.title).toBe('Anime tracking');
    });
    expect(result.current.detail).toBeNull();
  });

  it.each([
    ['downloads', 'common.downloads'],
    ['profiles', 'common.profiles'],
    ['requests', 'common.requests'],
    ['inbox', 'common.notifications'],
  ] as const satisfies ReadonlyArray<readonly [string, StringKey]>)(
    'names the %s page by its own title',
    async (panel, title) => {
      const { result } = await renderHook(() => useAccountPanelHead(panel), {
        wrapper: CacheScope,
      });

      expect(result.current.title).toBe(say(title));
    },
  );

  it('names a page it does not know as the account', async () => {
    const { result } = await renderHook(() => useAccountPanelHead('nowhere'), {
      wrapper: CacheScope,
    });

    expect(result.current).toEqual({ title: say('common.account'), detail: null });
  });

  it('names one of the account’s profiles by its name', async () => {
    const { result } = await renderHook(() => useAccountPanelHead(`profile:${SAM.id}`), {
      wrapper: CacheScope,
    });

    await waitFor(() => {
      expect(result.current.title).toBe('Sam');
    });
    expect(result.current.detail).toBeNull();
  });

  it('names a profile it cannot find as a profile', async () => {
    const { result } = await renderHook(
      () => useAccountPanelHead('profile:00000000-0000-4000-8000-0000000000ff'),
      { wrapper: CacheScope },
    );

    await waitFor(() => {
      expect(fetchProfileList).toHaveBeenCalled();
    });
    expect(result.current.title).toBe(say('common.profile'));
  });

  it.each([
    [
      'controls',
      'screens.householdProfiles.parentalControls',
      'screens.householdProfiles.whatNameMayWatchAndDo',
    ],
    [
      'screenTime',
      'screens.householdProfiles.screenTime',
      'screens.householdProfiles.dailyLimitsAndBedtimeForName',
    ],
    [
      'blocked',
      'phone.theAccount.parentalControls.blockedTitles',
      'phone.theAccount.parentalControls.keptFromNameWhatever',
    ],
    [
      'allowed',
      'phone.theAccount.parentalControls.allowedTitles',
      'phone.theAccount.parentalControls.letPastNamesAgeLimits',
    ],
  ] as const satisfies ReadonlyArray<readonly [string, StringKey, StringKey]>)(
    'names a profile’s %s page, with a line about it naming whose it is',
    async (part, title, detail) => {
      const { result } = await renderHook(() => useAccountPanelHead(`profile:${SAM.id}:${part}`), {
        wrapper: CacheScope,
      });

      await waitFor(() => {
        expect(result.current).toEqual({ title: say(title), detail: say(detail, { name: 'Sam' }) });
      });
    },
  );
});
