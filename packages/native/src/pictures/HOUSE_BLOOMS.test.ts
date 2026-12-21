import { HOUSE_BLOOMS } from './HOUSE_BLOOMS';

describe('HOUSE_BLOOMS', () => {
  it('lays six blooms of the house lights down the screen, strongest at the top', () => {
    expect(HOUSE_BLOOMS.match(/radial-gradient/gu)).toHaveLength(6);
    expect(HOUSE_BLOOMS).toContain(
      'radial-gradient(ellipse 80% 45% at 12% 8%, rgba(56, 68, 150, 0.36), transparent 70%)',
    );
    expect(HOUSE_BLOOMS).toContain(
      'radial-gradient(ellipse 80% 45% at 82% 90%, rgba(56, 68, 150, 0.22), transparent 70%)',
    );
  });

  it('cycles through the house lights, starting again once they run out', () => {
    expect(HOUSE_BLOOMS).toContain('at 88% 14%, rgba(48, 60, 138, 0.36)');
    expect(HOUSE_BLOOMS).toContain('at 20% 86%, rgba(40, 50, 118, 0.22)');
  });
});
