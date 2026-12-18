import { describe, expect, it } from 'vitest';
import { separatorStyles } from './separatorStyles';

describe('separatorStyles', () => {
  it('draws a hairline across or upright', () => {
    expect(separatorStyles({ orientation: 'horizontal' })).toContain('h-px');
    expect(separatorStyles({ orientation: 'vertical' })).toContain('w-px');
  });

  it('dashes and fades along the way it runs', () => {
    expect(separatorStyles({ orientation: 'vertical', look: 'dashed' })).toContain('to_bottom');
    expect(separatorStyles({ orientation: 'horizontal', look: 'fade' })).toContain(
      'linear-gradient(to_right',
    );
  });

  it('insets itself in a menu by the way it runs', () => {
    expect(separatorStyles({ orientation: 'horizontal', inset: 'menu' })).toContain('mx-1.5 my-1');
    expect(separatorStyles({ orientation: 'vertical', inset: 'menu' })).toContain('m-1');
  });
});
