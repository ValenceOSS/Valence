import { describe, expect, it } from 'vitest';
import { listDescriptionStyles } from './listDescriptionStyles';

describe('listDescriptionStyles', () => {
  it('sets the second line in quieter type', () => {
    expect(listDescriptionStyles()).toContain('text-muted');
  });
});
