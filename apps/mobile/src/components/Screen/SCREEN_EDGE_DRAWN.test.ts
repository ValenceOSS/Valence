import { SCREEN_EDGE_DRAWN } from './SCREEN_EDGE_DRAWN';

describe('SCREEN_EDGE_DRAWN', () => {
  it('keeps a phone’s margin on a phone', () => {
    expect(SCREEN_EDGE_DRAWN).toBe(20);
  });
});
