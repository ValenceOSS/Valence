import { render } from '@testing-library/react-native';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { fetchPluginContributions } from '@ValenceClient/plugins/fetchPluginContributions';
import { somePluginContributions } from '@ValenceClient/testing/somePluginContributions';
import { fetchAppPasswords } from '@ValenceClient/plugins/fetchAppPasswords';
import { TheAppPasswords } from './TheAppPasswords';

jest.mock('@ValenceClient/plugins/fetchPluginContributions', () => ({
  fetchPluginContributions: jest.fn(),
}));

jest.mock('@ValenceClient/plugins/fetchAppPasswords', () => ({ fetchAppPasswords: jest.fn() }));

beforeEach(() => {
  installPlatform(aFakePlatform());
  jest.mocked(fetchAppPasswords).mockResolvedValue({
    address: 'https://valence.example.com/rest',
    routes: [],
    passwords: [],
  });
});

describe('TheAppPasswords', () => {
  it('has a part for each plugin that takes app passwords', async () => {
    jest.mocked(fetchPluginContributions).mockResolvedValue({
      ...somePluginContributions(),
      apps: [{ pluginId: 'subsonic', pluginName: 'Subsonic' }],
    });

    const drawn = await render(<TheAppPasswords />, { wrapper: CacheScope });

    expect(await drawn.findByText('App passwords')).toBeTruthy();
    expect(await drawn.findByText('Subsonic')).toBeTruthy();
  });

  it('draws nothing where no plugin takes them', async () => {
    jest.mocked(fetchPluginContributions).mockResolvedValue(somePluginContributions());

    const drawn = await render(<TheAppPasswords />, { wrapper: CacheScope });

    expect(drawn.queryByText('App passwords')).toBeNull();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(TheAppPasswords.displayName).toBe('TheAppPasswords');
  });
});
