import { describe, expect, it } from 'vitest';
import { separatorLineStyles } from './separatorLineStyles';

describe('separatorLineStyles', () => {
  it('fades each line in from the outside', () => {
    const fade = separatorLineStyles({ look: 'fade' });
    expect(fade).toContain('first:bg-[linear-gradient(to_right');
    expect(fade).toContain('last:bg-[linear-gradient(to_left');
  });

  it('dashes the lines on either side of the label', () => {
    expect(separatorLineStyles({ look: 'dashed' })).toContain('repeating-linear-gradient');
  });
});
