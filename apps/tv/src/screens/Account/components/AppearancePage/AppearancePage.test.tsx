import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, userEvent } from '@testing-library/react-native';
import { pluginQueries } from '@ValenceClient/query/pluginQueries';
import { keepPluginTheme } from '@ValenceClient/plugins/keepPluginTheme';
import { aPluginTheme } from '@ValenceClient/testing/aPluginTheme';
import { somePluginContributions } from '@ValenceClient/testing/somePluginContributions';
import { AppearancePage } from '@ValenceTv/screens/Account/components/AppearancePage/AppearancePage';
import { layOutTheRoom } from '@ValenceTv/testing/layOutTheRoom';

const mockFocused = jest.fn<void, [string | undefined]>();

const mockChoose = jest.fn<void, [string | null]>();

let mockChoice: string | null = null;

jest.mock('@ValenceTv/navigation/giveFocusTo', () => ({
  giveFocusTo: (view: { props?: { accessibilityLabel?: string } } | null | undefined) => {
    mockFocused(view?.props?.accessibilityLabel);
  },
}));

jest.mock('@ValenceClient/plugins/keepPluginTheme', () => ({ keepPluginTheme: jest.fn() }));

jest.mock('@ValenceClient/plugins/usePluginThemeChoice', () => ({
  usePluginThemeChoice: () => ({ choice: mockChoice, choose: mockChoose }),
}));

const aCache = (hasThemes: boolean): QueryClient => {
  const cache = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });

  cache.setQueryData(
    pluginQueries.contributions().queryKey,
    hasThemes ? somePluginContributions() : somePluginContributions({ themes: [] }),
  );

  return cache;
};

type Told = {
  hasThemes?: boolean;
  language?: string;
  onLanguage?: (id: string) => void;
  isTurningNextTime?: boolean;
  isThemeNextTime?: boolean;
  onTop?: () => void;
  onBelow?: () => void;
};

const drawPage = (told: Told = {}) =>
  render(
    <QueryClientProvider client={aCache(told.hasThemes ?? false)}>
      <AppearancePage
        language={told.language ?? 'en'}
        onLanguage={told.onLanguage ?? jest.fn()}
        isTurningNextTime={told.isTurningNextTime ?? false}
        isThemeNextTime={told.isThemeNextTime ?? false}
        onTop={told.onTop ?? jest.fn()}
        onBelow={told.onBelow ?? jest.fn()}
      />
    </QueryClientProvider>,
  );

beforeEach(() => {
  mockChoice = null;
  mockChoose.mockClear();
  mockFocused.mockClear();
  jest.mocked(keepPluginTheme).mockClear();
  jest.spyOn(global, 'fetch').mockImplementation(() => new Promise(() => undefined));
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('AppearancePage', () => {
  it('offers only the language where no plugin has a dark theme, as the page’s first row', async () => {
    const onTop = jest.fn();
    const drawn = await drawPage({ onTop });

    expect(drawn.getByText('Appearance')).toBeTruthy();
    expect(drawn.queryByRole('button', { name: /^Theme, /u })).toBeNull();

    await fireEvent(drawn.getByRole('button', { name: 'Language, English' }), 'focus');

    expect(onTop).toHaveBeenCalledTimes(1);
  });

  it('chooses a language from a list, handing the remote back to its row', async () => {
    const onLanguage = jest.fn();
    const drawn = await drawPage({ onLanguage });

    await userEvent.press(drawn.getByRole('button', { name: 'Language, English' }));
    await layOutTheRoom(drawn);
    await userEvent.press(drawn.getByRole('button', { name: 'Same as this device' }));

    expect(onLanguage).toHaveBeenCalledWith('device');
    expect(mockFocused).toHaveBeenCalledWith('Language, English');
    expect(drawn.queryByRole('button', { name: 'Same as this device' })).toBeNull();
  });

  it('offers a plugin’s dark theme above the language, naming the one chosen', async () => {
    mockChoice = 'night-sky/midnight';
    const onTop = jest.fn();
    const onBelow = jest.fn();
    const drawn = await drawPage({ hasThemes: true, onTop, onBelow });

    await fireEvent(drawn.getByRole('button', { name: 'Theme, Midnight' }), 'focus');
    await fireEvent(drawn.getByRole('button', { name: 'Language, English' }), 'focus');

    expect(onTop).toHaveBeenCalledTimes(1);
    expect(onBelow).toHaveBeenCalledTimes(1);
  });

  it('keeps the plugin theme chosen, or goes back to Valence’s own', async () => {
    const drawn = await drawPage({ hasThemes: true });

    await userEvent.press(drawn.getByRole('button', { name: 'Theme, Valence' }));
    await layOutTheRoom(drawn);
    await userEvent.press(drawn.getByRole('button', { name: 'Midnight, Night Sky' }));

    expect(keepPluginTheme).toHaveBeenCalledWith(
      'night-sky',
      expect.objectContaining({ id: aPluginTheme().id }),
    );
    expect(mockChoose).toHaveBeenLastCalledWith('night-sky/midnight');

    await userEvent.press(drawn.getByRole('button', { name: 'Theme, Valence' }));
    await layOutTheRoom(drawn);
    await userEvent.press(drawn.getByRole('button', { name: 'Valence' }));

    expect(keepPluginTheme).toHaveBeenLastCalledWith('', null);
    expect(mockChoose).toHaveBeenLastCalledWith(null);
  });

  it('says when a choice takes effect only the next time Valence opens', async () => {
    const drawn = await drawPage({ isTurningNextTime: true, isThemeNextTime: true });

    expect(drawn.getByText('This theme is applied the next time you open Valence.')).toBeTruthy();
    expect(
      drawn.getByText('The layout turns to suit this language the next time Valence opens.'),
    ).toBeTruthy();
  });

  it('says nothing of the next time where nothing waits for it', async () => {
    const drawn = await drawPage();

    expect(drawn.queryByText('This theme is applied the next time you open Valence.')).toBeNull();
    expect(
      drawn.queryByText('The layout turns to suit this language the next time Valence opens.'),
    ).toBeNull();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AppearancePage.displayName).toBe('AppearancePage');
  });
});
