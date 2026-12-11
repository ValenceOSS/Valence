import { describe, expect, it } from 'vitest';
import { coverTagOf } from './coverTagOf';

describe('coverTagOf', () => {
  it('tags the same cover at the same size the same way every time', () => {
    expect(coverTagOf(new Uint8Array([1, 2, 3]), 'small')).toBe(
      coverTagOf(new Uint8Array([1, 2, 3]), 'small'),
    );
  });

  it('tags a cover chosen anew differently, so it is seen at once', () => {
    expect(coverTagOf(new Uint8Array([1, 2, 3]), undefined)).not.toBe(
      coverTagOf(new Uint8Array([4, 5, 6]), undefined),
    );
  });

  it('tags each size of a cover apart', () => {
    expect(coverTagOf(new Uint8Array([1]), 'small')).not.toBe(
      coverTagOf(new Uint8Array([1]), 'large'),
    );
  });
});
