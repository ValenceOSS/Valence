import { describe, expect, it } from 'vitest';
import { photoMomentMoreStyles } from './photoMomentMoreStyles';

describe('photoMomentMoreStyles', () => {
  it('veils the last tile behind the count of the rest', () => {
    expect(photoMomentMoreStyles()).toContain('inset-0');
    expect(photoMomentMoreStyles()).toContain('[backdrop-filter:blur(6px)]');
  });
});
