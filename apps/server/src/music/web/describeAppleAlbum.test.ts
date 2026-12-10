import { describe, expect, it } from 'vitest';
import { aWebThatAnswers } from '@ValenceServer/testing/aWebThatAnswers';
import { describeAppleAlbum } from './describeAppleAlbum';

const PREVIEW = 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/taste.m4a';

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
  'entity=song': {
    results: [
      { wrapperType: 'collection', collectionId: 1752214909 },
      {
        wrapperType: 'track',
        kind: 'song',
        discNumber: 1,
        trackNumber: 2,
        trackName: 'Espresso',
        trackTimeMillis: 175_459,
      },
      {
        wrapperType: 'track',
        kind: 'song',
        discNumber: 1,
        trackNumber: 1,
        trackName: 'Taste',
        previewUrl: PREVIEW,
        trackTimeMillis: 157_280,
      },
      { wrapperType: 'track', kind: 'music-video', trackNumber: 3, trackName: 'Espresso (Video)' },
    ],
  },
};

const PAGE = `<script id="serialized-server-data">${JSON.stringify({
  modalPresentationDescriptor: { paragraphText: 'Some people kill their nemeses with kindness.' },
})}</script>`;

describe('describeAppleAlbum', () => {
  it('says what Apple Music knows of an album: its notes, genre, label and songs in order, with their previews', async () => {
    const web = aWebThatAnswers(ALBUM, { 'music.apple.com/us/album/short-n-sweet': PAGE });

    expect(
      await describeAppleAlbum(web, { title: 'Short n’ Sweet', artistName: 'Sabrina Carpenter' }),
    ).toEqual({
      notes: 'Some people kill their nemeses with kindness.',
      genre: 'Pop',
      label: 'Island Records, a division of UMG Recordings, Inc.',
      tracks: [
        {
          disc: 1,
          number: 1,
          title: 'Taste',
          seconds: 157,
          previewUrl: `/api/music/catalogue/previews?from=${encodeURIComponent(PREVIEW)}`,
        },
        { disc: 1, number: 2, title: 'Espresso', seconds: 175, previewUrl: null },
      ],
    });
    expect(web.text).toHaveBeenCalledWith(
      'https://music.apple.com/us/album/short-n-sweet/1752214909',
    );
  });

  it('keeps the songs and the rest where the page has no notes', async () => {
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
  it('finds the album by its barcodes and reads its songs from the same lookup', async () => {
    const web = aWebThatAnswers(
      {
        'upc=4050538279': {
          results: [
            {
              wrapperType: 'collection',
              collectionId: 11,
              collectionName: 'Short n’ Sweet',
              collectionViewUrl: null,
              artworkUrl100: null,
              primaryGenreName: 'Pop',
              copyright: null,
              trackCount: 1,
            },
            {
              wrapperType: 'track',
              kind: 'song',
              collectionId: 11,
              discNumber: 1,
              trackNumber: 1,
              trackName: 'Taste',
              trackTimeMillis: 157_280,
            },
            {
              wrapperType: 'track',
              kind: 'song',
              collectionId: 11,
              discNumber: 1,
              trackNumber: 1,
              trackName: 'Taste',
              trackTimeMillis: 157_280,
            },
            {
              wrapperType: 'track',
              kind: 'song',
              collectionId: 12,
              discNumber: 1,
              trackNumber: 1,
              trackName: 'From another edition',
              trackTimeMillis: 1000,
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
    ).toMatchObject({ genre: 'Pop', tracks: [{ number: 1, title: 'Taste', seconds: 157 }] });
    expect(
      (
        await describeAppleAlbum(web, {
          title: 'Short n’ Sweet',
          artistName: 'Sabrina Carpenter',
          barcodes: ['4050538279'],
        })
      )?.tracks,
    ).toHaveLength(1);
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
