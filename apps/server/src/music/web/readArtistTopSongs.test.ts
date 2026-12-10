import { describe, expect, it, vi } from 'vitest';
import { readArtistTopSongs } from './readArtistTopSongs';
import { findAppleArtist } from './findAppleArtist';
import type { JsonValue } from '@ValenceContracts/schemas/JsonValue';

vi.mock('./findAppleArtist', () => ({ findAppleArtist: vi.fn() }));

const PREVIEW = 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/a.m4a';

const SONGS: JsonValue = {
  results: [
    { wrapperType: 'artist', kind: '', trackName: '' },
    {
      wrapperType: 'track',
      kind: 'song',
      trackName: 'Glue',
      collectionName: 'Bicep',
      trackTimeMillis: 268_000,
      previewUrl: PREVIEW,
      artworkUrl100: 'https://is1-ssl.mzstatic.com/image/thumb/a/glue.jpg/100x100bb.jpg',
    },
    {
      wrapperType: 'track',
      kind: 'song',
      trackName: 'Apricots',
      collectionName: 'Apricots - Single',
    },
    { wrapperType: 'track', kind: 'song', trackName: 'glue', collectionName: 'Glue EP' },
  ],
};

const aWeb = () => ({
  json: vi.fn(() => Promise.resolve(SONGS)),
  bytes: () => Promise.resolve(null),
  text: () => Promise.resolve(null),
});

describe('readArtistTopSongs', () => {
  it('reads an artist’s songs most played first, each once, with where their preview plays', async () => {
    const web = aWeb();

    await expect(readArtistTopSongs(web, 'Bicep', '406148755')).resolves.toEqual([
      {
        title: 'Glue',
        album: 'Bicep',
        albumType: null,
        seconds: 268,
        previewUrl: `/api/music/catalogue/previews?from=${encodeURIComponent(PREVIEW)}`,
        appleCoverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/a/glue.jpg/1200x1200cc.jpg',
      },
      {
        title: 'Apricots',
        album: 'Apricots',
        albumType: 'single',
        seconds: null,
        previewUrl: null,
        appleCoverUrl: null,
      },
    ]);
    expect(web.json).toHaveBeenCalledWith(
      'https://itunes.apple.com/lookup?id=406148755&entity=song&limit=25',
    );
    expect(findAppleArtist).not.toHaveBeenCalled();
  });

  it('finds the artist by name where Apple has not said their id, and has nothing where it cannot', async () => {
    vi.mocked(findAppleArtist).mockResolvedValueOnce({ id: 7, link: null });

    expect(await readArtistTopSongs(aWeb(), 'Bicep', null)).toHaveLength(2);

    vi.mocked(findAppleArtist).mockResolvedValueOnce(null);

    expect(await readArtistTopSongs(aWeb(), 'Nobody', null)).toEqual([]);
  });
});
