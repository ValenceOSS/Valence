import { describe, expect, it } from 'vitest';
import { switchStyles } from './switchStyles';

describe('switchStyles', () => {
  it('grows the track and text together', () => {
    const large = switchStyles({ size: 'lg', tone: 'page', look: 'plain', described: false });
    expect(large).toContain('[--h:44px]');
    expect(large).toContain('[--fs:16px]');
  });

  it('turns white over a picture', () => {
    expect(
      switchStyles({ size: 'xs', tone: 'overlay', look: 'plain', described: false }),
    ).toContain('text-white');
  });

  it('lines up with the label when there is a description under it', () => {
    expect(switchStyles({ size: 'xs', tone: 'page', look: 'row', described: true })).toContain(
      'items-start',
    );
  });
});
