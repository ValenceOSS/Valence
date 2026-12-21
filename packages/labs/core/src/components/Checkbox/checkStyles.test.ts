import { describe, expect, it } from 'vitest';
import { checkStyles } from './checkStyles';

describe('checkStyles', () => {
  it('sizes the box and the text together', () => {
    expect(checkStyles({ size: 'lg', look: 'plain', described: false, mark: false })).toContain(
      '[--b:22px]',
    );
  });

  it('outlines a ticked card', () => {
    expect(checkStyles({ size: 'md', look: 'card', described: false, mark: false })).toContain(
      'has-data-checked:',
    );
  });

  it('lets a picture of a checkbox pass clicks through', () => {
    expect(checkStyles({ size: 'md', look: 'plain', described: false, mark: true })).toContain(
      'pointer-events-none',
    );
  });
});
