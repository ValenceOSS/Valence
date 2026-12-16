import { userEvent } from '@testing-library/react-native';
import { fetchPluginSurface } from '@ValenceClient/plugins/fetchPluginSurface';
import { actOnPluginSurface } from '@ValenceClient/plugins/actOnPluginSurface';
import { SurfaceSchema } from '@ValenceSDK/surface/SurfaceSchema';
import { PluginPanel } from '@ValenceTv/components/PluginPanels/components/PluginPanel/PluginPanel';
import { drawInACache } from '@ValenceTv/testing/drawInACache';

jest.mock('@ValenceClient/plugins/fetchPluginSurface', () => ({ fetchPluginSurface: jest.fn() }));
jest.mock('@ValenceClient/plugins/actOnPluginSurface', () => ({ actOnPluginSurface: jest.fn() }));

const props = {
  pluginId: 'anilist',
  pluginName: 'AniList',
  panelId: 'score',
  title: 'Score',
  on: 'title' as const,
  subjectId: '00000000-0000-4000-8000-000000000001',
};

describe('PluginPanel', () => {
  it('shows a code to finish connecting an account on a phone', async () => {
    jest.mocked(fetchPluginSurface).mockResolvedValue(
      SurfaceSchema.parse({
        blocks: [
          {
            type: 'button',
            label: 'Connect AniList',
            action: { id: 'valence.accounts.connect', payload: { provider: 'anilist' } },
          },
        ],
      }),
    );
    jest.mocked(actOnPluginSurface).mockResolvedValue({
      kind: 'navigate',
      to: '/api/plugins/anilist/accounts/anilist/connect',
    });
    const drawn = await drawInACache(<PluginPanel {...props} />);

    await userEvent.press(await drawn.findByText('Connect AniList'));

    expect(await drawn.findByText('Sign in on your phone')).toBeTruthy();
    expect(drawn.queryByText('Connect AniList')).toBeNull();
  });

  it('leaves out a panel that cannot be read', async () => {
    jest.mocked(fetchPluginSurface).mockRejectedValue(new Error('Away'));
    const drawn = await drawInACache(<PluginPanel {...props} />);

    expect(drawn.toJSON()).toBeNull();
  });
});
