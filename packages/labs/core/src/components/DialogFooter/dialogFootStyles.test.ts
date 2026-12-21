import { describe, expect, it } from 'vitest';
import { dialogFootStyles } from './dialogFootStyles';

describe('dialogFootStyles', () => {
  it('stacks the buttons on a narrow screen', () => {
    expect(dialogFootStyles()).toContain('[@media(max-width:639px)]:flex-col-reverse');
  });
});
