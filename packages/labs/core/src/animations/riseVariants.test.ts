import { describe, expect, it } from 'vitest';
import { riseVariants } from './riseVariants';

describe('riseVariants', () => {
  it('rises into place and leaves upward', () => {
    expect(riseVariants.hidden).toEqual({ opacity: 0, y: 18 });
  });
});
