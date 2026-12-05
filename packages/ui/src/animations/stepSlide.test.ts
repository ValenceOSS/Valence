import { describe, expect, it } from 'vitest';
import { stepSlide } from './stepSlide';

describe('stepSlide', () => {
  it('arrives from the side it was reached from and leaves by the other', () => {
    const variants = stepSlide(false);
    const enter = variants.enter;
    const exit = variants.exit;

    expect(typeof enter === 'function' ? enter(1, {}, {}) : enter).toMatchObject({ x: 56 });
    expect(typeof enter === 'function' ? enter(-1, {}, {}) : enter).toMatchObject({ x: -56 });
    expect(typeof exit === 'function' ? exit(1, {}, {}) : exit).toMatchObject({ x: -56 });
  });

  it('only fades for somebody who asked for less movement', () => {
    expect(stepSlide(true)).toStrictEqual({
      enter: { opacity: 0 },
      center: { opacity: 1 },
      exit: { opacity: 0 },
    });
  });
});
