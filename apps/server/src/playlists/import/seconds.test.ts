import { describe, expect, it } from 'vitest';
import { seconds } from './seconds';

describe('seconds', () => {
  it('carries a known length and leaves out an unknown one', () => {
    expect(seconds(268)).toEqual({ seconds: 268 });
    expect(seconds(undefined)).toEqual({});
  });
});
