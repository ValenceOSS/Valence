import { render, userEvent } from '@testing-library/react-native';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { fetchLibraries } from '@ValenceClient/library/fetchLibrary';
import { TheHidden } from './TheHidden';

jest.mock('@ValenceClient/library/fetchLibrary', () => ({
  ...jest.requireActual<object>('@ValenceClient/library/fetchLibrary'),
  fetchLibraries: jest.fn(),
}));

beforeEach(() => {
  installPlatform(aFakePlatform());
});

const A_LIBRARY = {
  id: '3fa85f64-5717-4562-b3fc-2c963f66afa7',
  name: 'Westerns',
  kind: 'movies',
  path: '/media/westerns',
  itemCount: 1,
  lastScannedAt: null,
  defaultAudioLanguage: null,
  filesAtOnce: null,
  takesRequests: true,
  requestProfileId: null,
  requestPath: null,
  keepsShowsTogether: true,
  higherProfileAsks: 'ask',
  coverShape: 'square',
} as const;

describe('TheHidden', () => {
  it('offers each whole library to hide with a switch, off while it is shown', async () => {
    jest.mocked(fetchLibraries).mockResolvedValue([A_LIBRARY]);
    const drawn = await render(<TheHidden onOpen={jest.fn()} />, { wrapper: CacheScope });

    expect(await drawn.findByText('Westerns')).toBeTruthy();
    expect(drawn.getByText('Whole libraries')).toBeTruthy();
    expect(drawn.getByLabelText('Hide the Westerns library')).toHaveProp('value', false);
  });

  it('offers each kind the server holds, opening a page of its hidden titles', async () => {
    jest.mocked(fetchLibraries).mockResolvedValue([A_LIBRARY]);
    const onOpen = jest.fn();
    const drawn = await render(<TheHidden onOpen={onOpen} />, { wrapper: CacheScope });

    expect(drawn.getByText('Single titles')).toBeTruthy();

    await userEvent.press(await drawn.findByText('Movies'));

    expect(onOpen).toHaveBeenCalledWith('movies');
  });

  it('offers no kind the server does not hold', async () => {
    jest.mocked(fetchLibraries).mockResolvedValue([A_LIBRARY]);
    const drawn = await render(<TheHidden onOpen={jest.fn()} />, { wrapper: CacheScope });

    await drawn.findByText('Westerns');

    expect(drawn.queryByText('Music')).toBeNull();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(TheHidden.displayName).toBe('TheHidden');
  });
});
