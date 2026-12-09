import { describe, expect, it } from 'vitest';
import { EditorsShelvesSchema } from './MusicEditors';

describe('EditorsShelvesSchema', () => {
  it('reads rows of the editors’ playlists', () => {
    const shelves = {
      shelves: [
        {
          title: 'Christmas is Coming',
          playlists: [
            {
              id: 'apple:pl.1',
              url: 'https://music.apple.com/gb/playlist/x/pl.1',
              title: 'Christmas Hits',
              curator: null,
              coverUrl: null,
              source: 'apple',
              leadArtist: null,
              chart: null,
            },
          ],
        },
      ],
    };

    expect(EditorsShelvesSchema.parse(shelves)).toEqual(shelves);
  });

  it('refuses a playlist from a source it does not know', () => {
    expect(
      EditorsShelvesSchema.safeParse({
        shelves: [
          {
            title: 'x',
            playlists: [
              {
                id: '1',
                url: 'https://a.b',
                title: 'x',
                curator: null,
                coverUrl: null,
                source: 'z',
              },
            ],
          },
        ],
      }).success,
    ).toBe(false);
  });
});
