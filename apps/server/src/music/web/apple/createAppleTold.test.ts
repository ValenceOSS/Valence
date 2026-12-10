import { describe, expect, it, vi } from 'vitest';
import type { JsonValue } from '@ValenceContracts/schemas/JsonValue';
import { createAppleTold } from './createAppleTold';

describe('createAppleTold', () => {
  it('recalls an artist’s Apple id by their name, however it is written', () => {
    const told = createAppleTold();

    told.learnArtist('Olivia Dean', '1487253329');

    expect(told.artistIdOf('olivia dean')).toBe('1487253329');
    expect(told.artistIdOf('Somebody Else')).toBeNull();
  });

  it('recalls a charted album’s title and artist by its Apple id', () => {
    const told = createAppleTold();

    told.learnAlbum('1772699510', { title: 'An Album', artist: 'A Band' });

    expect(told.albumOf('1772699510')).toEqual({ title: 'An Album', artist: 'A Band' });
    expect(told.albumOf('1')).toBeNull();
  });

  it('learns nothing that is not an Apple id', () => {
    const told = createAppleTold();

    told.learnArtist('A Band', 'not-an-id');
    told.learnAlbum('../x', { title: 'An Album', artist: 'A Band' });

    expect(told.artistIdOf('A Band')).toBeNull();
    expect(told.albumOf('../x')).toBeNull();
  });

  it('recalls a song’s Apple id and its store by its title and artist, however written', () => {
    const told = createAppleTold();

    told.learnSong({ title: 'Man I Need', artist: 'Olivia Dean' }, '1810367521', 'GB');

    expect(told.songOf({ title: 'man i need ', artist: 'OLIVIA DEAN' })).toEqual({
      id: '1810367521',
      store: 'gb',
    });
    expect(told.songOf({ title: 'So Easy', artist: 'Olivia Dean' })).toBeNull();

    told.learnSong({ title: 'Bad', artist: 'Nobody' }, 'not-an-id', 'gb');
    told.learnSong({ title: 'Bad', artist: 'Nobody' }, '123', 'nowhere');

    expect(told.songOf({ title: 'Bad', artist: 'Nobody' })).toBeNull();
  });

  it('keeps the artists’ and songs’ ids on disk, so a restart recalls them', async () => {
    vi.useFakeTimers();

    try {
      const held = new Map<string, JsonValue>();
      const answers = {
        read: (key: string) => Promise.resolve(held.get(key)),
        write: (key: string, value: JsonValue) => {
          held.set(key, value);

          return Promise.resolve();
        },
        sweep: () => Promise.resolve(0),
      };

      const told = createAppleTold(answers);

      told.learnArtist('Olivia Dean', '1487253329');
      told.learnSong({ title: 'Man I Need', artist: 'Olivia Dean' }, '1810367521', 'gb');
      await vi.advanceTimersByTimeAsync(6000);

      const again = createAppleTold(answers);

      await vi.advanceTimersByTimeAsync(0);

      expect(again.artistIdOf('Olivia Dean')).toBe('1487253329');
      expect(again.songOf({ title: 'Man I Need', artist: 'Olivia Dean' })).toEqual({
        id: '1810367521',
        store: 'gb',
      });
    } finally {
      vi.useRealTimers();
    }
  });
});
