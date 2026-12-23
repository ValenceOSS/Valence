import { aTrack } from '@ValenceClient/testing/aTrack';
import type { SongOnScreen } from '@ValenceContracts/schemas/OnScreen';

/**
 * A song playing in a scene, in the music library unless said otherwise.
 *
 * @param overrides - Anything about it that matters to the test.
 * @returns The song.
 */
const aSongOnScreen = (overrides: Partial<SongOnScreen> = {}): SongOnScreen => ({
  title: 'First Light',
  artist: 'Mara Quill',
  coverUrl: null,
  startSeconds: 0,
  endSeconds: 60,
  track: aTrack(1),
  ...overrides,
});

export { aSongOnScreen };
