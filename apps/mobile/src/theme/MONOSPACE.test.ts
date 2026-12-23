import { MONOSPACE } from './MONOSPACE';

describe('MONOSPACE', () => {
  it('sets codes in the iPhone’s own fixed-width font', () => {
    expect(MONOSPACE).toBe('ValenceMono-Regular');
  });
});
