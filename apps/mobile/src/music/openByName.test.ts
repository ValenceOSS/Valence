import { Alert } from 'react-native';
import { findByName } from '@ValenceClient/music/findByName';
import { openByName } from '@ValenceMobile/music/openByName';

jest.mock('@ValenceClient/music/findByName', () => ({ findByName: jest.fn() }));

const aWay = () => ({ onArtist: jest.fn(), onAlbum: jest.fn(), onAskAbout: jest.fn() });

describe('openByName', () => {
  let alerted = jest.spyOn(Alert, 'alert');

  beforeEach(() => {
    alerted = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  });

  it('opens the library’s page for an artist or album it has', async () => {
    const ways = aWay();

    jest
      .mocked(findByName)
      .mockResolvedValue({ place: { view: { kind: 'album', id: 'a' } }, isArtistInstead: false });
    await openByName({ kind: 'album', album: 'The Art of Loving', artist: 'Olivia Dean' }, ways);

    expect(ways.onAlbum).toHaveBeenCalledWith('a');
  });

  it('opens the page for asking for one the library lacks', async () => {
    const ways = aWay();

    jest
      .mocked(findByName)
      .mockResolvedValue({ place: { ask: { kind: 'artist', id: 'b' } }, isArtistInstead: false });
    await openByName({ kind: 'artist', artist: 'Olivia Dean' }, ways);

    expect(ways.onAskAbout).toHaveBeenCalledWith('artist', 'b');
    expect(alerted).not.toHaveBeenCalled();
  });

  it('says where an album’s artist opened in its place, and where nothing was found', async () => {
    const ways = aWay();

    jest.mocked(findByName).mockResolvedValueOnce({
      place: { view: { kind: 'artist', id: 'c' } },
      isArtistInstead: true,
    });
    await openByName({ kind: 'album', album: 'Nowhere', artist: 'Olivia Dean' }, ways);

    expect(ways.onArtist).toHaveBeenCalledWith('c');
    expect(alerted).toHaveBeenCalledWith(
      "Nowhere couldn't be found, so Olivia Dean is open instead.",
    );

    jest.mocked(findByName).mockResolvedValueOnce(null);
    await openByName({ kind: 'artist', artist: 'Nobody' }, ways);

    expect(alerted).toHaveBeenCalledWith("Nobody couldn't be found.");
  });
});
