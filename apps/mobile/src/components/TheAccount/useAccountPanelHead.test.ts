import { renderHook, waitFor } from '@testing-library/react-native';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { fetchPluginContributions } from '@ValenceClient/plugins/fetchPluginContributions';
import { somePluginContributions } from '@ValenceClient/testing/somePluginContributions';
import { useAccountPanelHead } from './useAccountPanelHead';

jest.mock('@ValenceClient/plugins/fetchPluginContributions', () => ({
  fetchPluginContributions: jest.fn(),
}));

beforeEach(() => {
  installPlatform(aFakePlatform());
  jest.mocked(fetchPluginContributions).mockResolvedValue(somePluginContributions());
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
});
