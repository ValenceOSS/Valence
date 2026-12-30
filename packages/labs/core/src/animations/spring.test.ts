import { describe, expect, it } from 'vitest';
import { spring } from './spring';

describe('spring', () => {
  it('springs at an everyday weight', () => {
    expect(spring).toMatchObject({ type: 'spring', stiffness: 320 });
  });
});
