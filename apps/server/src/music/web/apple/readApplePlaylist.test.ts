import { describe, expect, it, vi } from 'vitest';
import type { JsonValue } from '@ValenceContracts/schemas/JsonValue';
import type { MusicWeb } from '@ValenceServer/music/web/createMusicWeb';
import { readApplePlaylist } from './readApplePlaylist';

const pageOf = (sections: JsonValue) =>
  `<script type="application/json" id="serialized-server-data">${JSON.stringify({
    data: [{ data: { sections } }],
  })}</script>`;

const aWeb = (page: string | null) => {
  const web = {
    json: vi.fn((): Promise<JsonValue | null> => Promise.resolve(null)),
    bytes: vi.fn((): Promise<Uint8Array | null> => Promise.resolve(null)),
    text: vi.fn((): Promise<string | null> => Promise.resolve(page)),
  };

  return web satisfies MusicWeb;
};

describe('readApplePlaylist', () => {
  it('reads the name and songs of a playlist from its page, and which songs are on a single', async () => {
    const web = aWeb(
      pageOf([
        { itemKind: 'containerDetailHeaderLockup', items: [{ title: 'Today’s Hits' }] },
        {
          itemKind: 'trackLockup',
          items: [
            {
              title: 'Stop The Wedding!',
              artistName: 'Ashe',
              tertiaryLinks: [{ title: 'Stop The Wedding! - Single' }],
            },
            { title: 'No artist' },
          ],
        },
      ]),
    );

    await expect(
      readApplePlaylist(web, 'https://music.apple.com/GB/playlist/todays-hits/pl.f4d1'),
    ).resolves.toEqual({
      name: 'Today’s Hits',
      songs: [
        {
          title: 'Stop The Wedding!',
          artist: 'Ashe',
          album: 'Stop The Wedding!',
          albumType: 'single',
          coverUrl: null,
          appleArtists: [],
        },
      ],
      skipped: 1,
    });
    expect(web.text).toHaveBeenCalledWith('https://music.apple.com/gb/playlist/pl.f4d1');
  });

  it('reads the cover of the record each song is on, as large as covers are kept', async () => {
    const web = aWeb(
      pageOf([
        {
          itemKind: 'trackLockup',
          items: [
            {
              title: 'Man I Need',
              artistName: 'Olivia Dean',
              tertiaryLinks: [{ title: 'The Art of Loving' }],
              artwork: {
                dictionary: {
                  url: 'https://is1-ssl.mzstatic.com/image/thumb/Music221/a/b.rgb.jpg/{w}x{h}bb.{f}',
                },
              },
            },
          ],
        },
      ]),
    );

    expect(
      (await readApplePlaylist(web, 'https://music.apple.com/gb/playlist/pl.f4d1'))?.songs[0]
        ?.coverUrl,
    ).toBe('https://is1-ssl.mzstatic.com/image/thumb/Music221/a/b.rgb.jpg/1200x1200cc.jpg');
  });

  it('reads the Apple id of each of a song’s artists', async () => {
    const artist = (title: string, id: string) => ({
      title,
      segue: {
        destination: { contentDescriptor: { kind: 'artist', identifiers: { storeAdamID: id } } },
      },
    });
    const web = aWeb(
      pageOf([
        {
          itemKind: 'trackLockup',
          items: [
            {
              title: 'Rein Me In',
              artistName: 'Sam Fender & Olivia Dean',
              subtitleLinks: [artist('Sam Fender', '1'), artist('Olivia Dean', '1487253329')],
            },
          ],
        },
      ]),
    );

    expect(
      (await readApplePlaylist(web, 'https://music.apple.com/gb/playlist/pl.f4d1'))?.songs[0]
        ?.appleArtists,
    ).toEqual([
      { name: 'Sam Fender', id: '1' },
      { name: 'Olivia Dean', id: '1487253329' },
    ]);
  });

  it('reads each song’s own Apple id, in the store the playlist is from, and its length', async () => {
    const web = aWeb(
      pageOf([
        {
          itemKind: 'trackLockup',
          items: [
            {
              title: 'Man I Need',
              artistName: 'Olivia Dean',
              contentDescriptor: { kind: 'song', identifiers: { storeAdamID: '1810367521' } },
              duration: 262_960,
            },
            { title: 'Rein Me In', artistName: 'Sam Fender & Olivia Dean' },
          ],
        },
      ]),
    );
    const songs = (await readApplePlaylist(web, 'https://music.apple.com/GB/playlist/pl.f4d1'))
      ?.songs;

    expect(songs?.[0]?.appleSong).toEqual({ id: '1810367521', store: 'gb' });
    expect(songs?.[0]?.seconds).toBe(263);
    expect(songs?.[1]?.seconds).toBeUndefined();
    expect(songs?.[1]?.appleSong).toBeUndefined();
  });

  it('reads nothing from a link that is not an Apple Music playlist', async () => {
    const web = aWeb(null);

    await expect(readApplePlaylist(web, 'https://example.com/playlist/1')).resolves.toBeNull();
    expect(web.text).not.toHaveBeenCalled();
  });

  it('reads nothing from a page with no songs', async () => {
    await expect(
      readApplePlaylist(aWeb(pageOf([])), 'https://music.apple.com/us/playlist/x/pl.1'),
    ).resolves.toBeNull();
  });
});
