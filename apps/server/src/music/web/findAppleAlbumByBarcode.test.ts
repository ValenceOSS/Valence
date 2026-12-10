import { describe, expect, it, vi } from 'vitest';
import { findAppleAlbumByBarcode } from './findAppleAlbumByBarcode';

const EDITION = {
  wrapperType: 'collection',
  collectionId: 11,
  collectionName: 'RELAXED',
  collectionViewUrl: 'https://music.apple.com/gb/album/relaxed/11',
  artworkUrl100: 'https://img/11/100x100bb.jpg',
  primaryGenreName: 'Alternative',
  copyright: '℗ 2017 A Label',
  trackCount: 2,
};

const SONG = (collectionId: number, trackNumber: number) => ({
  wrapperType: 'track',
  kind: 'song',
  trackId: collectionId * 100 + trackNumber,
  collectionId,
  trackNumber,
  trackName: `Song ${trackNumber.toString()}`,
});

describe('findAppleAlbumByBarcode', () => {
  it('finds an album by its editions’ barcodes, with its songs, in one lookup', async () => {
    const answer = { results: [EDITION, SONG(11, 1), SONG(11, 2)] };
    const json = vi.fn((_url: string) => Promise.resolve(answer));

    expect(
      await findAppleAlbumByBarcode({ json }, ['4050538279', '0756786615'], 'Relaxed'),
    ).toEqual({
      album: {
        id: 11,
        link: 'https://music.apple.com/gb/album/relaxed/11',
        artworkUrl: 'https://img/11/100x100bb.jpg',
        genre: 'Alternative',
        copyright: '℗ 2017 A Label',
      },
      songs: answer,
    });
    expect(json).toHaveBeenCalledTimes(1);
    expect(json.mock.calls[0]?.[0]).toBe(
      'https://itunes.apple.com/lookup?upc=4050538279,0756786615&entity=song&limit=200',
    );
  });

  it('takes the edition called exactly what was asked for ahead of a deluxe one listed first', async () => {
    const deluxe = {
      ...EDITION,
      collectionId: 12,
      collectionName: 'Relaxed (Deluxe)',
      trackCount: 3,
    };
    const json = () =>
      Promise.resolve({
        results: [
          deluxe,
          EDITION,
          SONG(12, 1),
          SONG(11, 1),
          SONG(11, 2),
          deluxe,
          EDITION,
          SONG(11, 1),
        ],
      });

    const found = await findAppleAlbumByBarcode({ json }, ['4050538279', '0756786615'], 'Relaxed');

    expect(found?.album.id).toBe(11);
    expect(found?.songs).not.toBeNull();
  });

  it('takes an edition of the album where none is called exactly what was asked for', async () => {
    const deluxe = { ...EDITION, collectionName: 'Relaxed (Deluxe)' };
    const json = () => Promise.resolve({ results: [deluxe, SONG(11, 1), SONG(11, 2)] });

    expect((await findAppleAlbumByBarcode({ json }, ['4050538279'], 'Relaxed'))?.album.id).toBe(11);
  });

  it('takes the album ahead of the single named after it that its barcodes also bring', async () => {
    const single = {
      ...EDITION,
      collectionId: 13,
      collectionName: 'Relaxed - Single',
      trackCount: 1,
    };
    const json = () =>
      Promise.resolve({ results: [single, EDITION, SONG(13, 1), SONG(11, 1), SONG(11, 2)] });

    expect(
      (await findAppleAlbumByBarcode({ json }, ['4050538279'], 'Relaxed', 'album'))?.album.id,
    ).toBe(11);
    expect(
      (await findAppleAlbumByBarcode({ json }, ['4050538279'], 'Relaxed', 'single'))?.album.id,
    ).toBe(13);
  });

  it('takes the edition with the fewest songs where none is called exactly the album', async () => {
    const remastered = { ...EDITION, collectionId: 14, collectionName: 'Relaxed (Remastered)' };
    const superDeluxe = {
      ...EDITION,
      collectionId: 15,
      collectionName: 'Relaxed (Super Deluxe Edition) [2019 Remix]',
      trackCount: 40,
    };
    const json = () =>
      Promise.resolve({ results: [superDeluxe, remastered, SONG(14, 1), SONG(14, 2)] });

    expect((await findAppleAlbumByBarcode({ json }, ['4050538279'], 'Relaxed'))?.album.id).toBe(14);
  });

  it('takes the explicit edition ahead of the clean one called the same', async () => {
    const clean = { ...EDITION, collectionId: 16, collectionExplicitness: 'cleaned' };
    const explicit = { ...EDITION, collectionId: 17, collectionExplicitness: 'explicit' };
    const json = () => Promise.resolve({ results: [clean, explicit, SONG(17, 1), SONG(17, 2)] });

    expect((await findAppleAlbumByBarcode({ json }, ['4050538279'], 'Relaxed'))?.album.id).toBe(17);
  });

  it('takes nothing called something else, so a wrong barcode cannot bring the wrong album', async () => {
    const json = () =>
      Promise.resolve({ results: [{ ...EDITION, collectionName: 'Unwound' }, SONG(11, 1)] });

    expect(await findAppleAlbumByBarcode({ json }, ['4050538279'], 'Relaxed')).toBeNull();
  });

  it('leaves the songs to be asked for where the answer was cut off before all of them', async () => {
    const json = () => Promise.resolve({ results: [EDITION, SONG(11, 1)] });

    expect((await findAppleAlbumByBarcode({ json }, ['4050538279'], 'Relaxed'))?.songs).toBeNull();
  });

  it('asks nothing where there is no barcode worth asking with', async () => {
    const json = vi.fn(() => Promise.resolve(null));

    expect(await findAppleAlbumByBarcode({ json }, ['', 'not-a-code'], 'Relaxed')).toBeNull();
    expect(json).not.toHaveBeenCalled();
  });
});
