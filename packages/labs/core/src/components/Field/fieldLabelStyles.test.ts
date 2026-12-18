import { describe, expect, it } from 'vitest';
import { fieldLabelStyles } from './fieldLabelStyles';

describe('fieldLabelStyles', () => {
  it('greys out the name of a disabled control', () => {
    expect(fieldLabelStyles()).toContain('data-disabled:text-muted');
  });
});
