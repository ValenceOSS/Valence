import { render, userEvent } from '@testing-library/react-native';
import { View } from 'react-native';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { fetchPlaylists } from '@ValenceClient/music/fetchPlaylists';
import { fetchPlaylistFolders } from '@ValenceClient/music/fetchPlaylistFolders';
import { fetchLiked } from '@ValenceClient/music/fetchMusic';
import { usePlaylistsPart } from '@ValenceMobile/components/TheLibrary/components/TheMusic/usePlaylistsPart';
import type { PlaylistSummary } from '@ValenceContracts/schemas/Playlist';

jest.mock('@ValenceClient/music/fetchPlaylists', () => ({
  ...jest.requireActual<object>('@ValenceClient/music/fetchPlaylists'),
  fetchPlaylists: jest.fn(),
}));
jest.mock('@ValenceClient/music/fetchPlaylistFolders');
jest.mock('@ValenceClient/music/fetchMusic', () => ({
  ...jest.requireActual<object>('@ValenceClient/music/fetchMusic'),
  fetchLiked: jest.fn(),
}));

const aPlaylist = (id: string, name: string): PlaylistSummary => ({
  id,
  name,
  description: null,
  isShared: false,
  isOrdered: false,
  isMine: true,
  owner: null,
  entryCount: 2,
  lostCount: 0,
  missingCount: 0,
  durationSeconds: 60,
  artworkAlbumIds: [],
  hasOwnArtwork: false,
  catalogueUrl: null,
  isPreview: false,
  isSmart: false,
  rules: null,
  updatedAt: '',
});

const GYM = aPlaylist('00000000-0000-4000-8000-0000000000a1', 'Gym');
const CHILL = aPlaylist('00000000-0000-4000-8000-0000000000a2', 'Chill');
const MOVING = { id: '00000000-0000-4000-8000-0000000000f1', parentId: null, name: 'Moving' };

const Probe = ({ onPlaylist }: { onPlaylist: (playlistId: string) => void }) => {
  const part = usePlaylistsPart({
    onPlaylist,
    onLiked: jest.fn(),
    onNew: jest.fn(),
    isWanted: true,
  });

  return (
    <>
      {part.above}
      {part.tiles.map((tile) => (
        <View key={tile.key}>{tile.draw(100)}</View>
      ))}
    </>
  );
};

beforeEach(() => {
  installPlatform(aFakePlatform());
  jest.mocked(fetchPlaylists).mockResolvedValue([GYM, CHILL]);
  jest.mocked(fetchLiked).mockResolvedValue([]);
  jest.mocked(fetchPlaylistFolders).mockResolvedValue({
    folders: [MOVING],
    filed: [{ playlistId: GYM.id, folderId: MOVING.id }],
  });
});

describe('usePlaylistsPart', () => {
  it('shows folders before the playlists filed in none, and opens one in place', async () => {
    const onPlaylist = jest.fn();
    const drawn = await render(<Probe onPlaylist={onPlaylist} />, { wrapper: CacheScope });

    expect(await drawn.findByText('Moving')).toBeTruthy();
    expect(drawn.getByText('Chill')).toBeTruthy();
    expect(drawn.queryByText('Gym')).toBeNull();

    await userEvent.press(drawn.getByText('Moving'));

    expect(await drawn.findByText('Gym')).toBeTruthy();
    expect(drawn.queryByText('Chill')).toBeNull();

    await userEvent.press(drawn.getByText('Gym'));

    expect(onPlaylist).toHaveBeenCalledWith(GYM.id);

    await userEvent.press(drawn.getByText('Playlists'));

    expect(await drawn.findByText('Chill')).toBeTruthy();
  });
});
