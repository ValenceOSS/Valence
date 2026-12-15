import { renderHook, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { aPluginTheme } from '@ValenceClient/testing/aPluginTheme';
import { PluginThemeSchema } from '@ValenceSDK/theme/PluginThemeSchema';
import { somePluginContributions } from '@ValenceClient/testing/somePluginContributions';
import { fetchPluginContributions } from '@ValenceClient/plugins/fetchPluginContributions';
import { useDarkThemes } from '@ValenceTv/plugins/useDarkThemes';
import type { ReactNode } from 'react';

jest.mock('@ValenceClient/plugins/fetchPluginContributions', () => ({
  fetchPluginContributions: jest.fn(),
}));

const Scope = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    {children}
  </QueryClientProvider>
);

describe('useDarkThemes', () => {
  it('offers the themes with dark colours and leaves out those with light ones alone', async () => {
    const lightOnly = PluginThemeSchema.parse({
      id: 'daylight',
      name: 'Daylight',
      light: aPluginTheme().dark,
    });

    jest.mocked(fetchPluginContributions).mockResolvedValue(
      somePluginContributions({
        themes: [
          { ...aPluginTheme(), pluginId: 'night-sky', pluginName: 'Night Sky' },
          { ...lightOnly, pluginId: 'sun', pluginName: 'Sun' },
        ],
      }),
    );

    const { result } = await renderHook(() => useDarkThemes(), { wrapper: Scope });

    await waitFor(() => {
      expect(result.current.map((theme) => theme.name)).toEqual(['Midnight']);
    });
  });

  it('offers nothing before the server has said', async () => {
    jest.mocked(fetchPluginContributions).mockReturnValue(new Promise(() => undefined));

    const { result } = await renderHook(() => useDarkThemes(), { wrapper: Scope });

    expect(result.current).toEqual([]);
  });
});
