import { faceMarkOf } from './faceMarkOf';

describe('faceMarkOf', () => {
  it('sizes the chip at about a third of the face, a little over its start corner', () => {
    expect(faceMarkOf(100, 'start')).toEqual({
      mark: {
        position: 'absolute',
        width: 36,
        height: 36,
        borderRadius: 18,
        bottom: -4,
        left: -4,
        alignItems: 'center',
        justifyContent: 'center',
      },
      glyph: 21,
    });
  });

  it('sits in the end corner where asked', () => {
    const { mark } = faceMarkOf(100, 'end');

    expect(mark).toMatchObject({ right: -4, bottom: -4 });
    expect(mark).not.toHaveProperty('left');
  });

  it('never draws the chip too small to read on a small face', () => {
    const { mark, glyph } = faceMarkOf(24, 'start');

    expect(mark.width).toBe(18);
    expect(glyph).toBe(10);
  });

  it('stops growing once it is large enough to read', () => {
    expect(faceMarkOf(200, 'end').mark.width).toBe(40);
    expect(faceMarkOf(80, 'end').mark.width).toBeLessThan(faceMarkOf(100, 'end').mark.width);
  });
});
