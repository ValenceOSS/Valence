import { render } from '@testing-library/react-native';
import { Text } from 'react-native';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { aLinkedServerFace } from '@ValenceClient/testing/aLinkedServerFace';
import { fetchLibraries } from '@ValenceClient/library/fetchLibrary';
import { fetchLinkedServerFaces } from '@ValenceClient/linking/fetchLinkedServerFaces';
import { fetchThisServerFace } from '@ValenceClient/linking/fetchThisServerFace';
import { ALibrariesByServer } from './ALibrariesByServer';

jest.mock('@ValenceClient/library/fetchLibrary', () => ({
  ...jest.requireActual<object>('@ValenceClient/library/fetchLibrary'),
  fetchLibraries: jest.fn(),
}));

jest.mock('@ValenceClient/linking/fetchLinkedServerFaces', () => ({
  fetchLinkedServerFaces: jest.fn(),
}));

jest.mock('@ValenceClient/linking/fetchThisServerFace', () => ({
  fetchThisServerFace: jest.fn(),
}));

const LAKE_HOUSE = aLinkedServerFace({ name: 'Lake House' });

const FILMS = { id: 'films', name: 'Films' };

const SERIES = { id: 'series', name: 'Series', linkedServerId: null };

const THEIR_FILMS = { id: 'their-films', name: 'Their films', linkedServerId: LAKE_HOUSE.id };

/**
 * Draws one library as a row of its name.
 *
 * @param library - The library.
 * @returns Its row.
 */
const rowOf = (library: { id: string; name: string }) => (
  <Text key={library.id}>{library.name}</Text>
);

beforeEach(() => {
  jest.mocked(fetchLibraries).mockResolvedValue([]);
  jest.mocked(fetchLinkedServerFaces).mockResolvedValue([LAKE_HOUSE]);
  jest.mocked(fetchThisServerFace).mockResolvedValue(null);
});

describe('ALibrariesByServer', () => {
  it('draws the libraries as they are where all are this server’s', async () => {
    const drawn = await render(<ALibrariesByServer libraries={[FILMS, SERIES]} rowOf={rowOf} />, {
      wrapper: CacheScope,
    });

    expect(drawn.getByText('Films')).toBeTruthy();
    expect(drawn.getByText('Series')).toBeTruthy();
    expect(drawn.queryByText('This server')).toBeNull();
  });

  it('puts this server’s under a heading of its own and each linked server’s under its name', async () => {
    const drawn = await render(
      <ALibrariesByServer libraries={[FILMS, THEIR_FILMS]} rowOf={rowOf} />,
      { wrapper: CacheScope },
    );

    expect(drawn.getByText('This server')).toBeTruthy();
    expect(drawn.getByText('Films')).toBeTruthy();
    expect(await drawn.findByText('Lake House')).toBeTruthy();
    expect(drawn.getByText('Their films')).toBeTruthy();
  });

  it('draws no heading for this server where all come from elsewhere', async () => {
    const drawn = await render(<ALibrariesByServer libraries={[THEIR_FILMS]} rowOf={rowOf} />, {
      wrapper: CacheScope,
    });

    expect(await drawn.findByText('Lake House')).toBeTruthy();
    expect(drawn.queryByText('This server')).toBeNull();
  });

  it('calls a server it cannot name a linked server', async () => {
    jest.mocked(fetchLinkedServerFaces).mockResolvedValue([]);

    const drawn = await render(<ALibrariesByServer libraries={[THEIR_FILMS]} rowOf={rowOf} />, {
      wrapper: CacheScope,
    });

    expect(drawn.getByText('Linked server')).toBeTruthy();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ALibrariesByServer.displayName).toBe('ALibrariesByServer');
  });
});
