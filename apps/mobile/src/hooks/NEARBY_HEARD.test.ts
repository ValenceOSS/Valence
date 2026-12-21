import { NEARBY_HEARD } from './NEARBY_HEARD';

describe('NEARBY_HEARD', () => {
  it('starts out having heard of no server nearby', () => {
    expect(NEARBY_HEARD.size).toBe(0);
  });
});
