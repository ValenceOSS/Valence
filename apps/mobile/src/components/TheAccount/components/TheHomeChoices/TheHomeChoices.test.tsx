import { Alert } from 'react-native';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { aLibrary } from '@ValenceClient/testing/aLibrary';
import { aLinkedServerFace } from '@ValenceClient/testing/aLinkedServerFace';
import { fetchLibraries } from '@ValenceClient/library/fetchLibrary';
import { fetchFacets } from '@ValenceClient/library/fetchFacets';
import { fetchLinkedServerFaces } from '@ValenceClient/linking/fetchLinkedServerFaces';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { useHomePreferences } from '@ValenceClient/home/useHomePreferences';
import { TheHomeChoices } from './TheHomeChoices';

type Change = ReturnType<typeof useHomePreferences>['change'];

const FILMS = aLibrary({ id: '00000000-0000-4000-8000-0000000000a1', name: 'Films' });

const SERIES = aLibrary({
  id: '00000000-0000-4000-8000-0000000000a2',
  name: 'Series',
  kind: 'shows',
});

const MUSIC = aLibrary({
  id: '00000000-0000-4000-8000-0000000000a3',
  name: 'Music',
  kind: 'music',
});

const LAKE_HOUSE = aLinkedServerFace({ name: 'Lake House' });

const change = jest.fn<ReturnType<Change>, Parameters<Change>>();

jest.mock('@ValenceClient/library/fetchLibrary', () => ({
  ...jest.requireActual<object>('@ValenceClient/library/fetchLibrary'),
  fetchLibraries: jest.fn(),
}));

jest.mock('@ValenceClient/library/fetchFacets', () => ({ fetchFacets: jest.fn() }));

jest.mock('@ValenceClient/linking/fetchLinkedServerFaces', () => ({
  fetchLinkedServerFaces: jest.fn(),
}));

jest.mock('@ValenceClient/about/useServerHas');

jest.mock('@ValenceClient/home/useHomePreferences');

beforeEach(() => {
  installPlatform(aFakePlatform());
  change.mockReset();
  change.mockResolvedValue(true);
  jest.mocked(useServerHas).mockReturnValue(true);
  jest.mocked(useHomePreferences).mockReturnValue({
    isUnreadable: false,
    readAgain: jest.fn(),
    preferences: {
      leftOutLibraryIds: [SERIES.id],
      leftOutGenres: ['Westerns'],
      leftOutSections: [],
    },
    change,
  });
  jest.mocked(fetchLibraries).mockResolvedValue([SERIES, MUSIC, FILMS]);
  jest.mocked(fetchFacets).mockResolvedValue({
    genres: ['Comedy', 'Drama'],
    decades: [],
    maxRating: 10,
    audioLanguages: [],
    audioCodecs: [],
    audioChannels: [],
    occasions: [],
  });
  jest.mocked(fetchLinkedServerFaces).mockResolvedValue([]);
});

describe('TheHomeChoices', () => {
  it('offers a switch for each library of films and programmes, on where it shows on home', async () => {
    const drawn = await render(<TheHomeChoices />, { wrapper: CacheScope });

    expect(
      await drawn.findByRole('switch', { name: 'Show Films on home', checked: true }),
    ).toBeTruthy();
    expect(drawn.getByRole('switch', { name: 'Show Series on home', checked: false })).toBeTruthy();
    expect(drawn.queryByRole('switch', { name: 'Show Music on home' })).toBeNull();
  });

  it('leaves a library off home when its switch is turned off, and back on when turned on', async () => {
    const drawn = await render(<TheHomeChoices />, { wrapper: CacheScope });

    await fireEvent(
      await drawn.findByRole('switch', { name: 'Show Films on home' }),
      'valueChange',
      false,
    );
    await fireEvent(
      drawn.getByRole('switch', { name: 'Show Series on home' }),
      'valueChange',
      true,
    );

    const was = { leftOutLibraryIds: [SERIES.id], leftOutGenres: [], leftOutSections: [] };

    expect(change.mock.calls[0]?.[0]).toBeInstanceOf(Function);
    expect(
      change.mock.calls.map(([asked]) => (typeof asked === 'function' ? asked(was) : asked)),
    ).toEqual([{ leftOutLibraryIds: [SERIES.id, FILMS.id] }, { leftOutLibraryIds: [] }]);
  });

  it('offers a switch for every genre the libraries hold and any already left off, off where it is', async () => {
    const drawn = await render(<TheHomeChoices />, { wrapper: CacheScope });

    await fireEvent(
      await drawn.findByRole('switch', { name: 'Show Comedy on home', checked: true }),
      'valueChange',
      false,
    );

    expect(
      drawn.getByRole('switch', { name: 'Show Westerns on home', checked: false }),
    ).toBeTruthy();
    expect(
      change.mock.calls.map(([asked]) =>
        typeof asked === 'function'
          ? asked({ leftOutLibraryIds: [], leftOutGenres: ['Westerns'], leftOutSections: [] })
          : asked,
      ),
    ).toEqual([{ leftOutGenres: ['Westerns', 'Comedy'] }]);
  });

  it('says so where a change could not be kept', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);

    change.mockResolvedValue(false);

    const drawn = await render(<TheHomeChoices />, { wrapper: CacheScope });

    await fireEvent(
      await drawn.findByRole('switch', { name: 'Show Drama on home' }),
      'valueChange',
      false,
    );

    await waitFor(() => {
      expect(alert).toHaveBeenCalledWith('Couldn’t save your home page settings. Try again.');
    });
  });

  it('says which server each library is on where some are on a linked one', async () => {
    jest
      .mocked(fetchLibraries)
      .mockResolvedValue([FILMS, { ...SERIES, linkedServerId: LAKE_HOUSE.id }]);
    jest.mocked(fetchLinkedServerFaces).mockResolvedValue([LAKE_HOUSE]);

    const drawn = await render(<TheHomeChoices />, { wrapper: CacheScope });

    expect(await drawn.findByText('Lake House')).toBeTruthy();
    expect(drawn.getByText('This server')).toBeTruthy();
  });

  it('draws nothing on a server that cannot leave anything off home', async () => {
    jest.mocked(useServerHas).mockReturnValue(false);
    jest
      .mocked(useHomePreferences)
      .mockReturnValue({ isUnreadable: false, readAgain: jest.fn(), preferences: null, change });

    const drawn = await render(<TheHomeChoices />, { wrapper: CacheScope });

    expect(drawn.toJSON()).toBeNull();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(TheHomeChoices.displayName).toBe('TheHomeChoices');
  });
});
