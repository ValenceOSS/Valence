import { glowOf } from './glowOf';

describe('glowOf', () => {
  it('lets a strong glow fall from the top corner and a softer one across from it', () => {
    expect(glowOf('#3a8ee8', true)).toBe(
      'radial-gradient(circle at 82% 0%, rgba(58, 142, 232, 0.95) 0%, rgba(58, 142, 232, 0.5) 32%, rgba(58, 142, 232, 0) 70%), radial-gradient(circle at 8% 30%, rgba(58, 142, 232, 0.25) 0%, rgba(58, 142, 232, 0) 55%)',
    );
  });

  it('glows less on a light page', () => {
    const glow = glowOf('#3a8ee8', false);

    expect(glow).toContain('rgba(58, 142, 232, 0.6) 0%');
    expect(glow).toContain('rgba(58, 142, 232, 0.3) 32%');
    expect(glow).toContain('rgba(58, 142, 232, 0.15) 0%');
  });

  it('rises from the middle of a television screen', () => {
    const glow = glowOf('#3a8ee8', true, true);

    expect(glow).toContain('radial-gradient(circle 82% 0% at 50% 50%, ');
    expect(glow).toContain('radial-gradient(circle 0% 30% at 50% 50%, ');
    expect(glow).not.toContain('at 82% 0%');
  });

  it('draws nothing from a colour it cannot read', () => {
    expect(glowOf('not a colour', true)).not.toContain('rgba');
  });
});
