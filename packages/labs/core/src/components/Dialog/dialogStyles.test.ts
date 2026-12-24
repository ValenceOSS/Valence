import { describe, expect, it } from 'vitest';
import { dialogStyles } from './dialogStyles';

describe('dialogStyles', () => {
  it('raises a sheet from the foot of the screen, following a pull while it is pulled', () => {
    expect(dialogStyles()).toContain(
      '[&&&[data-size=sheet]:is([data-starting-style],[data-ending-style])]:[translate:0_100%]',
    );
    expect(dialogStyles()).toContain('[&&&[data-size=sheet]]:[translate:0_var(--pull,0px)]');
    expect(dialogStyles()).toContain('[&&&&[data-size=sheet][data-pulled]]:[transition:none]');
  });

  it('eases the dialog in from a little smaller', () => {
    expect(dialogStyles()).toContain(
      '[&:is([data-starting-style],[data-ending-style])]:[scale:0.95]',
    );
  });
});
