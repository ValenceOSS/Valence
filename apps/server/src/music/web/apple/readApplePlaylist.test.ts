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
  it('reads the name and songs of a playlist from its page', async () => {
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
      songs: [{ title: 'Stop The Wedding!', artist: 'Ashe', album: 'Stop The Wedding!' }],
      skipped: 1,
    });
    expect(web.text).toHaveBeenCalledWith('https://music.apple.com/gb/playlist/pl.f4d1');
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
