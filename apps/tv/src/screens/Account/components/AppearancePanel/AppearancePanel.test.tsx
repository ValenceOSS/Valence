import { act, render, userEvent, waitFor } from '@testing-library/react-native';
import { BackHandler, TVEventControl } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { somePluginContributions } from '@ValenceClient/testing/somePluginContributions';
import { fetchPluginContributions } from '@ValenceClient/plugins/fetchPluginContributions';
import { choosePluginTheme, chosenPluginTheme } from '@ValenceClient/plugins/pluginThemeChoice';
import { keptPluginTheme } from '@ValenceClient/plugins/keptPluginTheme';
import { AppearancePanel } from '@ValenceTv/screens/Account/components/AppearancePanel/AppearancePanel';
import type { ReactNode } from 'react';

jest.mock('@ValenceClient/plugins/fetchPluginContributions', () => ({
  fetchPluginContributions: jest.fn(),
}));

const Scope = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    {children}
  </QueryClientProvider>
);

const pressed: { back: Parameters<typeof BackHandler.addEventListener>[1] | null } = {
  back: null,
};

/**
 * Presses the remote's Menu button.
 */
const pressMenu = async () => {
  await act(async () => {
    pressed.back?.({ type: 'hardwareBackPress', timeStamp: 0 });
    await Promise.resolve();
  });
};

beforeEach(() => {
  choosePluginTheme(null);
  pressed.back = null;
  jest.spyOn(TVEventControl, 'enableTVMenuKey').mockImplementation(() => undefined);
  jest.spyOn(TVEventControl, 'disableTVMenuKey').mockImplementation(() => undefined);
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_type, handler) => {
    pressed.back = handler;

    return { remove: () => undefined };
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('AppearancePanel', () => {
  it('lists the theme and the language, each saying what it is now', async () => {
    jest.mocked(fetchPluginContributions).mockResolvedValue(somePluginContributions());
    const drawn = await render(
      <AppearancePanel language="fr" onLanguage={jest.fn()} onClose={jest.fn()} />,
      { wrapper: Scope },
    );

    expect(await drawn.findByRole('button', { name: 'Theme, Valence' })).toBeOnTheScreen();
    expect(drawn.getByRole('button', { name: 'Language, Français' })).toBeOnTheScreen();
    expect(drawn.getByText('Appearance')).toBeOnTheScreen();
  });

  it('chooses a plugin theme, keeps its colours and goes back with the remote on the theme', async () => {
    jest.mocked(fetchPluginContributions).mockResolvedValue(somePluginContributions());
    const drawn = await render(
      <AppearancePanel language="fr" onLanguage={jest.fn()} onClose={jest.fn()} />,
      { wrapper: Scope },
    );

    await userEvent.press(await drawn.findByRole('button', { name: 'Theme, Valence' }));
    await userEvent.press(drawn.getByRole('button', { name: 'Midnight, Night Sky' }));

    expect(chosenPluginTheme()).toBe('night-sky/midnight');
    expect(keptPluginTheme('night-sky/midnight')?.dark?.surface).toBe('#0b0d12');
    expect(drawn.getByRole('button', { name: 'Theme, Midnight' })).toHaveProp(
      'hasTVPreferredFocus',
      true,
    );

    await userEvent.press(drawn.getByRole('button', { name: 'Theme, Midnight' }));
    await userEvent.press(drawn.getByRole('button', { name: 'Valence' }));

    expect(chosenPluginTheme()).toBeNull();
  });

  it('chooses a language and goes back with the remote on the language', async () => {
    jest.mocked(fetchPluginContributions).mockResolvedValue(somePluginContributions());
    const onLanguage = jest.fn();
    const drawn = await render(
      <AppearancePanel language="fr" onLanguage={onLanguage} onClose={jest.fn()} />,
      { wrapper: Scope },
    );

    await userEvent.press(await drawn.findByRole('button', { name: 'Language, Français' }));

    expect(drawn.getByRole('button', { name: 'Français' })).toHaveProp('hasTVPreferredFocus', true);

    await userEvent.press(drawn.getByRole('button', { name: 'English' }));

    expect(onLanguage).toHaveBeenCalledWith('en');
    expect(drawn.getByRole('button', { name: 'Language, Français' })).toHaveProp(
      'hasTVPreferredFocus',
      true,
    );
  });

  it('goes back a step with Menu, then closes', async () => {
    jest.mocked(fetchPluginContributions).mockResolvedValue(somePluginContributions());
    const onClose = jest.fn();
    const drawn = await render(
      <AppearancePanel language="fr" onLanguage={jest.fn()} onClose={onClose} />,
      { wrapper: Scope },
    );

    await userEvent.press(await drawn.findByRole('button', { name: 'Language, Français' }));
    await pressMenu();

    expect(drawn.getByRole('button', { name: 'Language, Français' })).toBeOnTheScreen();
    expect(onClose).not.toHaveBeenCalled();

    await pressMenu();

    expect(onClose).toHaveBeenCalled();
  });

  it('lists the languages straight away where no plugin offers a dark theme', async () => {
    jest
      .mocked(fetchPluginContributions)
      .mockResolvedValue(somePluginContributions({ themes: [] }));
    const onLanguage = jest.fn();
    const onClose = jest.fn();
    const drawn = await render(
      <AppearancePanel language="fr" onLanguage={onLanguage} onClose={onClose} />,
      { wrapper: Scope },
    );

    await waitFor(() => {
      expect(fetchPluginContributions).toHaveBeenCalled();
    });

    expect(drawn.queryByRole('button', { name: 'Theme, Valence' })).toBeNull();

    await userEvent.press(drawn.getByRole('button', { name: 'English' }));

    expect(onLanguage).toHaveBeenCalledWith('en');
    expect(onClose).toHaveBeenCalled();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AppearancePanel.displayName).toBe('AppearancePanel');
  });
});
