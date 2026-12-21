import { describe, expect, it } from 'vitest';
import { FACE_SIZES } from './FACE_SIZES';

describe('FACE_SIZES', () => {
  it('overlaps faces in a group by less than a whole face, as AvatarGroup does', () => {
    expect(FACE_SIZES.step).toBeLessThan(FACE_SIZES.face);
    expect(FACE_SIZES.step).toBeGreaterThan(0);
  });
});
