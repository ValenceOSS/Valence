import { describe, expect, it } from 'vitest';
import { libraryOf } from './libraryOf';

describe('libraryOf', () => {
  it('makes a library of the size asked for, newest day first', () => {
    const { groups, photos } = libraryOf(120);
    expect(photos).toHaveLength(120);
    expect(groups.flatMap((g) => g.photos)).toHaveLength(120);
    expect(groups[0]!.title).toBe('Saturday 20 December');
    expect(groups[0]!.month).toBe('December');
  });

  it('mixes in videos with how long they run', () => {
    const video = libraryOf(60).photos.find((p) => p.kind === 'video');
    expect(video?.duration).toMatch(/^0:\d\d$/);
  });
});
