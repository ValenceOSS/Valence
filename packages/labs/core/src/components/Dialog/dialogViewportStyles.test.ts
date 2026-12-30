import { describe, expect, it } from 'vitest';
import { dialogViewportStyles } from './dialogViewportStyles';

describe('dialogViewportStyles', () => {
  it('stands a sheet on the foot of the screen, a little below its top', () => {
    expect(dialogViewportStyles()).toContain('data-[size=sheet]:[place-items:end_stretch]');
    expect(dialogViewportStyles()).toContain('sm:data-[size=sheet]:pt-[clamp(2.5rem,7vh,5rem)]');
  });

  it('centres the dialog in the screen', () => {
    expect(dialogViewportStyles()).toContain('place-items-center');
  });

  it('holds a sheet to the height of the screen, so what it holds scrolls inside it', () => {
    expect(dialogViewportStyles()).toContain(
      'data-[size=sheet]:[grid-template-rows:minmax(0,1fr)]',
    );
  });
});
