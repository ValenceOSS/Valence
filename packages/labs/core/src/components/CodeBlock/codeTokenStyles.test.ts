import { describe, expect, it } from 'vitest';
import { codeTokenStyles } from './codeTokenStyles';

describe('codeTokenStyles', () => {
  it('sets comments in italic', () => {
    expect(codeTokenStyles({ kind: 'comment' })).toContain('italic');
  });
});
