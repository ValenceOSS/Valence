import { describe, expect, it } from 'vitest';
import { aWebThatAnswers } from '@ValenceServer/testing/aWebThatAnswers';
import { readListenBrainzPlaylist } from './readListenBrainzPlaylist';

describe('readListenBrainzPlaylist', () => {
  it('reads a playlist’s name and songs, counting what it could not read', async () => {
    const web = aWebThatAnswers({
      '/1/playlist/p1': {
        playlist: {
          title: 'Weekly Jams',
          track: [
            { title: 'One', creator: 'A', album: 'Alpha' },
            { title: 'Two', creator: 'B' },
            { title: 'Broken' },
          ],
        },
      },
    });

    await expect(readListenBrainzPlaylist(web, 'p1')).resolves.toEqual({
      name: 'Weekly Jams',
      songs: [
        { title: 'One', artist: 'A', album: 'Alpha' },
        { title: 'Two', artist: 'B', album: null },
      ],
      skipped: 1,
    });
  });

  it('names a playlist with no title nothing, and reads nothing it cannot find', async () => {
    const web = aWebThatAnswers({ '/1/playlist/p1': { playlist: { track: [] } } });

    await expect(readListenBrainzPlaylist(web, 'p1')).resolves.toEqual({
      name: null,
      songs: [],
      skipped: 0,
    });
    await expect(readListenBrainzPlaylist(aWebThatAnswers({}), 'p1')).resolves.toBeNull();
  });
});
