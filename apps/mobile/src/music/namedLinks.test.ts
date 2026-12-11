import { openByName } from '@ValenceMobile/music/openByName';
import { namedLinks } from '@ValenceMobile/music/namedLinks';

jest.mock('@ValenceMobile/music/openByName', () => ({
  openByName: jest.fn(() => Promise.resolve()),
}));

const ways = { onArtist: jest.fn(), onAlbum: jest.fn(), onAskAbout: jest.fn() };

describe('namedLinks', () => {
  it('opens a song’s artist and album by their names', () => {
    const links = namedLinks({ artist: 'Olivia Dean', album: 'The Art of Loving' }, ways);

    links.onArtist?.();
    links.onAlbum?.();

    expect(openByName).toHaveBeenCalledWith({ kind: 'artist', artist: 'Olivia Dean' }, ways);
    expect(openByName).toHaveBeenCalledWith(
      { kind: 'album', album: 'The Art of Loving', artist: 'Olivia Dean' },
      ways,
    );
  });

  it('offers no album where its list names none, and nothing where nothing can be asked for', () => {
    expect(namedLinks({ artist: 'Olivia Dean', album: null }, ways).onAlbum).toBeUndefined();
    expect(
      namedLinks(
        { artist: 'Olivia Dean', album: 'X' },
        { onArtist: jest.fn(), onAlbum: jest.fn(), onAskAbout: undefined },
      ),
    ).toEqual({});
  });
});
