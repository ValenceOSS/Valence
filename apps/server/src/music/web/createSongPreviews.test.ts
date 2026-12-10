import { describe, expect, it, vi } from 'vitest';
import { createAnswerKeeper } from '@ValenceServer/sources/createAnswerKeeper';
import type { JsonValue } from '@ValenceContracts/schemas/JsonValue';
import type { MusicWeb } from '@ValenceServer/music/web/createMusicWeb';
import { createSongPreviews } from './createSongPreviews';
import type { SongFound } from './SongFoundSchema';

const PREVIEW = (name: string) =>
  `https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview/${name}.m4a`;

const aWeb = (answer: (address: string) => JsonValue | null) => {
  const web = {
    json: vi.fn((address: string): Promise<JsonValue | null> => Promise.resolve(answer(address))),
    bytes: vi.fn((): Promise<Uint8Array | null> => Promise.resolve(null)),
    text: vi.fn((): Promise<string | null> => Promise.resolve(null)),
  };

  return web satisfies MusicWeb;
};

const kept = () => createAnswerKeeper<SongFound | null>(60_000);

describe('createSongPreviews', () => {
  it('looks up every song an Apple list named in one question for each store', async () => {
    const web = aWeb((address) => ({
      results: address.includes('country=gb')
        ? [
            {
              trackId: 1,
              trackName: 'Man I Need',
              artistName: 'Olivia Dean',
              previewUrl: PREVIEW('a'),
            },
            {
              trackId: 2,
              trackName: 'Rein Me In',
              artistName: 'Sam Fender',
              previewUrl: PREVIEW('b'),
            },
          ]
        : [
            {
              trackId: 3,
              trackName: 'Ordinary',
              artistName: 'Alex Warren',
              previewUrl: PREVIEW('c'),
            },
          ],
    }));
    const ids = new Map([
      ['Man I Need', { id: '1', store: 'gb' }],
      ['Rein Me In', { id: '2', store: 'gb' }],
      ['Ordinary', { id: '3', store: 'us' }],
    ]);
    const previews = createSongPreviews({
      web,
      told: { songOf: (song) => ids.get(song.title) ?? null },
      kept: kept(),
      gatheredForMs: 1,
    });

    const found = await Promise.all([
      previews.find({ title: 'Man I Need', artist: 'Olivia Dean', album: null }),
      previews.find({ title: 'Rein Me In', artist: 'Sam Fender', album: null }),
      previews.find({ title: 'Ordinary', artist: 'Alex Warren', album: null }),
    ]);

    expect(found).toEqual([PREVIEW('a'), PREVIEW('b'), PREVIEW('c')]);
    expect(web.json).toHaveBeenCalledTimes(2);
    expect(web.json).toHaveBeenCalledWith('https://itunes.apple.com/lookup?id=1,2&country=gb');
    expect(previews.knows({ title: 'Ordinary', artist: 'Alex Warren', album: null })).toBe(true);
  });

  it('looks up every song an Apple list named at once as it is read, and searches for none', async () => {
    const web = aWeb(() => ({
      results: [
        {
          trackId: 1,
          trackName: 'Man I Need',
          artistName: 'Olivia Dean',
          previewUrl: PREVIEW('a'),
        },
        { trackId: 2, trackName: 'Rein Me In', artistName: 'Sam Fender', previewUrl: PREVIEW('b') },
      ],
    }));
    const ids = new Map([
      ['Man I Need', { id: '1', store: 'gb' }],
      ['Rein Me In', { id: '2', store: 'gb' }],
    ]);
    const previews = createSongPreviews({
      web,
      told: { songOf: (song) => ids.get(song.title) ?? null },
      kept: kept(),
      gatheredForMs: 1,
    });
    const manINeed = { title: 'Man I Need', artist: 'Olivia Dean', album: null };
    const reinMeIn = { title: 'Rein Me In', artist: 'Sam Fender', album: null };
    const unnamed = { title: 'Unnamed', artist: 'Nobody', album: null };

    previews.warm([manINeed, reinMeIn, unnamed]);

    await vi.waitFor(() => {
      expect(previews.knows(reinMeIn)).toBe(true);
    });
    await expect(previews.find(manINeed)).resolves.toBe(PREVIEW('a'));
    expect(web.json).toHaveBeenCalledTimes(1);
    expect(previews.knows(unnamed)).toBe(false);
  });

  it('holds the length of each song it found to hand, and none of a song not yet found', async () => {
    const web = aWeb(() => ({
      results: [
        {
          trackName: 'Glue',
          artistName: 'Bicep',
          previewUrl: PREVIEW('g'),
          trackTimeMillis: 268_400,
        },
      ],
    }));
    const previews = createSongPreviews({ web, told: { songOf: () => null }, kept: kept() });
    const glue = { title: 'Glue', artist: 'Bicep', album: null };

    expect(previews.lengthOf(glue)).toBeNull();

    await previews.find(glue);

    expect(previews.lengthOf(glue)).toBe(268);
    expect(web.json).toHaveBeenCalledTimes(1);
  });

  it('searches for any other song by its title and artist, preferring the record named', async () => {
    const web = aWeb(() => ({
      results: [
        { trackName: 'Glue (Live)', artistName: 'Bicep', previewUrl: PREVIEW('live') },
        { trackName: 'Glue', artistName: 'Somebody Else', previewUrl: PREVIEW('other') },
        {
          trackName: 'Glue',
          artistName: 'Bicep',
          collectionName: 'Glue - Single',
          previewUrl: PREVIEW('single'),
        },
        {
          trackName: 'Glue',
          artistName: 'Bicep',
          collectionName: 'Bicep',
          previewUrl: PREVIEW('album'),
        },
      ],
    }));
    const previews = createSongPreviews({ web, told: { songOf: () => null }, kept: kept() });

    await expect(previews.find({ title: 'Glue', artist: 'Bicep', album: 'Bicep' })).resolves.toBe(
      PREVIEW('album'),
    );
    expect(web.json).toHaveBeenCalledWith(
      'https://itunes.apple.com/search?term=Bicep%20Glue&entity=song&limit=15',
    );
    await expect(previews.find({ title: 'Glue', artist: 'Bicep', album: null })).resolves.toBe(
      PREVIEW('album'),
    );
  });

  it('searches through the slower way out where it is given one', async () => {
    const web = aWeb(() => null);
    const searchWeb = aWeb(() => ({
      results: [{ trackName: 'Glue', artistName: 'Bicep', previewUrl: PREVIEW('g') }],
    }));
    const previews = createSongPreviews({
      web,
      searchWeb,
      told: { songOf: () => null },
      kept: kept(),
    });

    await expect(previews.find({ title: 'Glue', artist: 'Bicep', album: null })).resolves.toBe(
      PREVIEW('g'),
    );
    expect(web.json).not.toHaveBeenCalled();
  });

  it('matches a song whatever its "featuring" part, and by its first artist', async () => {
    const web = aWeb(() => ({
      results: [
        { trackName: 'Raindance (feat. Tems)', artistName: 'Dave', previewUrl: PREVIEW('r') },
      ],
    }));
    const previews = createSongPreviews({ web, told: { songOf: () => null }, kept: kept() });

    await expect(
      previews.find({ title: 'Raindance', artist: 'Dave & Tems', album: null }),
    ).resolves.toBe(PREVIEW('r'));
  });

  it('says there is none where Apple has no such song, or offers something not a preview', async () => {
    const web = aWeb(() => ({
      results: [
        { trackName: 'Glue', artistName: 'Bicep', previewUrl: 'https://example.com/glue.m4a' },
      ],
    }));
    const previews = createSongPreviews({ web, told: { songOf: () => null }, kept: kept() });

    await expect(
      previews.find({ title: 'Glue', artist: 'Bicep', album: null }),
    ).resolves.toBeNull();
    await expect(
      previews.find({ title: 'Vale', artist: 'Bicep', album: null }),
    ).resolves.toBeNull();
  });

  it('searches for a song whose Apple id finds nothing', async () => {
    const web = aWeb((address) =>
      address.includes('/lookup')
        ? { results: [] }
        : { results: [{ trackName: 'Glue', artistName: 'Bicep', previewUrl: PREVIEW('g') }] },
    );
    const previews = createSongPreviews({
      web,
      told: { songOf: () => ({ id: '9', store: 'gb' }) },
      kept: kept(),
      gatheredForMs: 1,
    });

    await expect(previews.find({ title: 'Glue', artist: 'Bicep', album: null })).resolves.toBe(
      PREVIEW('g'),
    );
  });

  it('refuses where Apple cannot be asked, rather than keeping the song as having none', async () => {
    const previews = createSongPreviews({
      web: aWeb(() => null),
      told: { songOf: () => null },
      kept: kept(),
    });

    await expect(previews.find({ title: 'Glue', artist: 'Bicep', album: null })).rejects.toThrow();
  });
});
