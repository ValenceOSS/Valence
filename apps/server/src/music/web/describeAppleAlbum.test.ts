import { describe, expect, it } from 'vitest';
import { aWebThatAnswers } from '@ValenceServer/testing/aWebThatAnswers';
import { describeAppleAlbum } from './describeAppleAlbum';

const ALBUM = {
  'itunes.apple.com/search': {
    results: [{ artistId: 7, artistName: 'Sabrina Carpenter' }],
  },
  'entity=album': {
    results: [
      {
        wrapperType: 'collection',
        collectionId: 1752214909,
        collectionName: 'Short n’ Sweet',
        collectionViewUrl: 'https://music.apple.com/us/album/short-n-sweet/1752214909?uo=4',
        artworkUrl100: 'https://img/a/100x100bb.jpg',
        primaryGenreName: 'Pop',
        copyright: '℗ 2024 Island Records, a division of UMG Recordings, Inc.',
      },
    ],
  },
};

const PAGE = `<script id="serialized-server-data">${JSON.stringify({
  modalPresentationDescriptor: { paragraphText: 'Some people kill their nemeses with kindness.' },
})}</script>`;

describe('describeAppleAlbum', () => {
  it('says what Apple Music knows of an album: its notes, genre and label', async () => {
    const web = aWebThatAnswers(ALBUM, { 'music.apple.com/us/album/short-n-sweet': PAGE });

    expect(
      await describeAppleAlbum(web, { title: 'Short n’ Sweet', artistName: 'Sabrina Carpenter' }),
    ).toEqual({
      notes: 'Some people kill their nemeses with kindness.',
      genre: 'Pop',
      label: 'Island Records, a division of UMG Recordings, Inc.',
    });
    expect(web.text).toHaveBeenCalledWith(
      'https://music.apple.com/us/album/short-n-sweet/1752214909',
    );
  });

  it('keeps the rest where the page has no notes', async () => {
    const web = aWebThatAnswers(ALBUM);

    expect(
      await describeAppleAlbum(web, { title: 'Short n’ Sweet', artistName: 'Sabrina Carpenter' }),
    ).toMatchObject({ notes: null, genre: 'Pop' });
  });

  it('says nothing of an album Apple Music does not have', async () => {
    expect(
      await describeAppleAlbum(aWebThatAnswers({}), { title: 'Nope', artistName: 'Nobody' }),
    ).toBeNull();
  });
});

describe('describeAppleAlbum by barcode', () => {
  it('finds the album by its barcodes', async () => {
    const web = aWebThatAnswers(
      {
        'upc=4050538279': {
          results: [
            {
              wrapperType: 'collection',
              collectionId: 11,
              collectionName: 'Short n’ Sweet',
              primaryGenreName: 'Pop',
              copyright: '℗ 2024 Island Records',
              trackCount: 12,
            },
          ],
        },
      },
      {},
    );

    expect(
      await describeAppleAlbum(web, {
        title: 'Short n’ Sweet',
        artistName: 'Sabrina Carpenter',
        barcodes: ['4050538279'],
      }),
    ).toEqual({ notes: null, genre: 'Pop', label: 'Island Records' });
    expect(web.json).toHaveBeenCalledTimes(1);
  });

  it('finds the album by its name where no edition was found by barcode', async () => {
    const web = aWebThatAnswers(ALBUM, { 'music.apple.com/us/album/short-n-sweet': PAGE });

    expect(
      await describeAppleAlbum(web, {
        title: 'Short n’ Sweet',
        artistName: 'Sabrina Carpenter',
        barcodes: ['4050538279'],
      }),
    ).toMatchObject({ genre: 'Pop' });
  });
});
