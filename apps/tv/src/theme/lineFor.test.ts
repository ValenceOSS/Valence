import { lineFor } from '@ValenceTv/theme/lineFor';

describe('lineFor', () => {
  it('gives a line a third again the height of its text, so descenders are not cut off', () => {
    expect(lineFor(40)).toBe(54);
    expect(lineFor(100)).toBe(135);
  });

  it('rounds to a whole point', () => {
    expect(lineFor(29)).toBe(39);
    expect(Number.isInteger(lineFor(31))).toBe(true);
  });
});
